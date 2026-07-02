# Patch sqlite3 with a newer bundled version required by ChromaDB (shared hosting fix)
try:
    __import__("pysqlite3")
    import sys
    sys.modules["sqlite3"] = sys.modules.pop("pysqlite3")
except ImportError:
    pass

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import get_settings
from app.core.exceptions import AppException
from app.core.logging import configure_logging, get_logger
from app.middleware.rate_limit import RateLimitMiddleware
from app.middleware.request_id import RequestIDMiddleware

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    settings = get_settings()
    logger.info("Starting Chatbot Platform API", env=settings.APP_ENV)

    # Verify DB connectivity
    from app.core.database import engine
    async with engine.connect() as conn:
        await conn.execute(__import__("sqlalchemy").text("SELECT 1"))
    logger.info("Database connection verified")

    yield

    logger.info("Shutting down")
    await engine.dispose()


def create_app() -> FastAPI:
    configure_logging()
    settings = get_settings()

    app = FastAPI(
        title="Chatbot Platform API",
        version="1.0.0",
        docs_url="/docs" if not settings.is_production else None,
        redoc_url="/redoc" if not settings.is_production else None,
        lifespan=lifespan,
    )

    # CORS — intentional origins only
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(RateLimitMiddleware)
    app.add_middleware(RequestIDMiddleware)

    # Global exception handler
    @app.exception_handler(AppException)
    async def app_exception_handler(request: Request, exc: AppException) -> JSONResponse:
        return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail})

    @app.exception_handler(Exception)
    async def generic_exception_handler(request: Request, exc: Exception) -> JSONResponse:
        logger.error("Unhandled exception", exc_info=exc)
        return JSONResponse(status_code=500, content={"detail": "Internal server error"})

    # API routers
    from app.api.v1 import auth, bots, sources, widget, conversations, analytics, leads, workspaces
    app.include_router(auth.router, prefix="/api/v1")
    app.include_router(workspaces.router, prefix="/api/v1")
    app.include_router(bots.router, prefix="/api/v1")
    app.include_router(sources.router, prefix="/api/v1")
    app.include_router(widget.router, prefix="/api/v1")
    app.include_router(conversations.router, prefix="/api/v1")
    app.include_router(analytics.router, prefix="/api/v1")
    app.include_router(leads.router, prefix="/api/v1")

    # Serve internal static assets (kept for backward compat)
    static_dir = Path(__file__).parent / "static"
    static_dir.mkdir(exist_ok=True)
    app.mount("/static", StaticFiles(directory=str(static_dir)), name="static")

    # Serve widget bundle at clean URL
    _widget_file = static_dir / "widget.js"

    @app.get("/widget.js", include_in_schema=False)
    async def serve_widget_js() -> FileResponse:
        if _widget_file.exists():
            return FileResponse(
                str(_widget_file),
                media_type="application/javascript",
                headers={"Cache-Control": "public, max-age=604800"},
            )
        raise HTTPException(status_code=404, detail="Widget bundle not built")

    # Catch-all: serve admin SPA for every unmatched route (must be last)
    _admin_dir = static_dir / "admin"
    _admin_index = _admin_dir / "index.html"

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_admin_spa(full_path: str) -> FileResponse:
        # Try to serve an exact file (JS/CSS/fonts/images inside the admin build)
        if full_path and _admin_dir.exists():
            try:
                candidate = (_admin_dir / full_path).resolve()
                if (
                    candidate.is_file()
                    and str(candidate).startswith(str(_admin_dir.resolve()))
                ):
                    return FileResponse(str(candidate))
            except Exception:
                pass
        # Fall back to SPA index for client-side routes
        if _admin_index.exists():
            return FileResponse(str(_admin_index), media_type="text/html")
        raise HTTPException(status_code=404, detail="Admin build not found. Run: npm run build")

    return app


app = create_app()
