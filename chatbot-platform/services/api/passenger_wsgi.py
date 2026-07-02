"""
Passenger WSGI entry point for cPanel shared hosting.
cPanel's "Setup Python App" looks for `application` in this file.

For streaming SSE (chat endpoint) to work correctly, the hosting server
must support chunked transfer encoding through Passenger. If you notice
that chat responses appear all at once instead of streaming, switch to
the uvicorn approach described in DEPLOY.md.
"""
import os
import sys

# Make the project root the working directory so relative paths in config work
PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
os.chdir(PROJ_DIR)
sys.path.insert(0, PROJ_DIR)

# Load environment variables from .env before importing the app
try:
    from dotenv import load_dotenv
    load_dotenv(os.path.join(PROJ_DIR, ".env"))
except ImportError:
    pass  # dotenv is optional if env vars are set another way

# Wrap the ASGI FastAPI app as a WSGI application for Passenger
from a2wsgi import ASGIMiddleware  # noqa: E402
from app.main import app as _asgi_app  # noqa: E402

application = ASGIMiddleware(_asgi_app)
