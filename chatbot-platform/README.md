# Chatbot Platform

A production-grade multi-tenant embeddable AI chatbot platform. Install a smart bot on any website with a single script tag. Bots answer strictly from your approved content using Anthropic's Claude API.

---

## Table of Contents

- [How It Works](#how-it-works)
- [Architecture](#architecture)
- [Local Development Setup](#local-development-setup)
- [Using the Admin Dashboard](#using-the-admin-dashboard)
- [Embedding the Widget](#embedding-the-widget)
- [API Reference](#api-reference)
- [Shared Hosting Deployment](#shared-hosting-deployment)
- [Environment Variables](#environment-variables)

---

## How It Works

```
Visitor types a question
        ↓
Widget sends message to API
        ↓
API retrieves relevant chunks from your knowledge base (ChromaDB)
        ↓
API builds a prompt: system instructions + retrieved context + conversation history
        ↓
Anthropic Claude generates a grounded answer (streaming)
        ↓
Answer streams back token-by-token to the visitor
        ↓
Conversation + usage stored in MySQL
```

**Key principle:** The bot only answers from content you have approved and uploaded. It will never hallucinate beyond what is in your knowledge base. If the answer is not found, it says so and offers to capture the visitor's contact details.

---

## Architecture

```
Browser (visitor)
  └── widget.js (IIFE, Shadow DOM)
        └── POST /api/v1/widget/chat  ──► FastAPI (Python)
                                              ├── RAG retrieval (ChromaDB + MySQL)
                                              ├── Anthropic API (streaming)
                                              └── MySQL (conversations, leads, analytics)

Browser (admin)
  └── admin-web (React SPA, port 3000)
        └── /api/v1/*  ──► FastAPI (Python)
```

| Layer | Technology |
|---|---|
| Backend API | Python 3.11, FastAPI, SQLAlchemy, Alembic |
| LLM | Anthropic Claude (claude-sonnet-4-6 default) |
| Database | MySQL 8.0 |
| Vector store | ChromaDB (file-based, no separate server needed) |
| Embeddings | Anthropic voyage-3 / sentence-transformers (local fallback) |
| Admin UI | React 18, Bootstrap 5, TanStack Query, Zustand |
| Widget | React 18, Vite IIFE build, Shadow DOM |

---

## Local Development Setup

### Prerequisites

- Python 3.11 (not 3.12/3.13 — pre-built wheels required)
- Node.js 20+
- MySQL 8.0+
- An Anthropic API key

### Step 1 — Clone and enter the project

```bash
cd chatbot-platform
```

### Step 2 — Backend setup

```bash
cd services/api

# Create virtual environment with Python 3.11
py -3.11 -m venv .venv

# Activate (Windows)
.venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### Step 3 — Configure environment

```bash
# Copy example env
cp ../../.env.example .env   # or: Copy-Item ..\..\\.env.example .env

# Edit .env — minimum required:
# MYSQL_PASSWORD=your_mysql_password
# ANTHROPIC_API_KEY=sk-ant-...
# JWT_SECRET=any-long-random-string
# SESSION_SECRET=another-long-random-string
```

### Step 4 — Create database and run migrations

```sql
-- In MySQL:
CREATE DATABASE chatbot_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

```bash
alembic upgrade head
```

### Step 5 — Seed demo data

```bash
python ../../infra/scripts/seed_demo.py
```

Output will show:
```
Admin email:    admin@demo.com
Admin password: demo1234
Bot public key: <your-key>
```

### Step 6 — Start the API

```bash
uvicorn app.main:app --reload
# API runs at http://localhost:8000
# OpenAPI docs at http://localhost:8000/docs
```

### Step 7 — Start the admin dashboard

```bash
# New terminal, from monorepo root
cd apps/admin-web
npm install
npm run dev
# Admin runs at http://localhost:3000
```

### Step 8 — Build and serve the widget

```bash
# New terminal
cd apps/embed-widget
npm install
npm run build
cp dist/widget.js ../../services/api/app/static/widget.js
```

### Step 9 — Start the demo site

```bash
# New terminal
cd apps/demo-site
npm install
npm run dev
# Demo runs at http://localhost:3002
```

---

## Using the Admin Dashboard

Navigate to `http://localhost:3000` and log in.

### 1. Create a Bot

Go to **Bots → New Bot** and fill in:

| Field | Description |
|---|---|
| Name | Display name shown in the chat panel header |
| Brand color | Hex color for the launcher bubble and UI accents |
| Welcome message | First message the visitor sees |
| Fallback email | Shown to visitors when the bot can't answer |
| Position | `bottom-right` or `bottom-left` |

After saving, go to the **Install** tab to get your embed code.

### 2. Add Knowledge Sources

Go to **Knowledge Sources** and add content your bot will answer from.

**Text** — paste any text content (product descriptions, policies, guides).

**FAQ** — enter question/answer pairs. Each pair becomes one chunk — most reliable for precise answers.

**File upload** — upload PDF, DOCX, or TXT files. Text is extracted, chunked, and indexed automatically.

After adding a source, it enters `pending` status, processes in the background, then becomes `indexed`. The bot can only answer from `indexed` sources.

### 3. Configure Allowed Domains

Go to **Bots → your bot → Domains** and add every domain where the widget will be embedded (e.g. `example.com`). The API rejects session requests from unlisted domains — this prevents unauthorized use of your bot key.

### 4. Monitor Conversations

Go to **Conversations** to see every chat session. Click a conversation to see the full thread including which knowledge chunks were used to generate each answer.

**Unresolved queries** appear when the bot couldn't find an answer. Review these to identify gaps in your knowledge base.

### 5. Leads

When a visitor asks something the bot can't answer, the bot offers to capture their contact details. Go to **Leads** to view and export these.

### 6. Analytics

Go to **Analytics** for an overview of:
- Total conversations and messages
- Unanswered question rate
- Leads captured
- Usage by day

---

## Embedding the Widget

Add one script tag to any HTML page — before `</body>`:

```html
<script src="https://your-api-domain.com/static/widget.js" data-bot="YOUR_BOT_PUBLIC_KEY"></script>
```

Replace:
- `your-api-domain.com` — domain where your API is hosted
- `YOUR_BOT_PUBLIC_KEY` — found in Admin → Bots → Install tab

**Works on:** plain HTML, WordPress (add to footer via theme editor or plugin), PHP sites, React/Vue/Angular SPAs, Laravel Blade templates.

The widget uses Shadow DOM — its styles are fully isolated from your site's CSS. It will never conflict with your existing design.

### Widget options

| Attribute | Description | Default |
|---|---|---|
| `data-bot` | Bot public key (required) | — |
| `data-api-url` | Override API URL | auto-detected from script src |

---

## API Reference

All admin endpoints require `Authorization: Bearer <token>` header (JWT from login).

### Auth
| Method | Path | Description |
|---|---|---|
| POST | `/api/v1/auth/login` | Login, returns access + refresh tokens |
| POST | `/api/v1/auth/logout` | Invalidate refresh token |
| GET | `/api/v1/auth/me` | Get current user |

### Bots
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/bots` | List bots for workspace |
| POST | `/api/v1/bots` | Create bot |
| GET | `/api/v1/bots/{id}` | Get bot |
| PUT | `/api/v1/bots/{id}` | Update bot |
| DELETE | `/api/v1/bots/{id}` | Delete bot |

### Knowledge Sources
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/sources` | List sources |
| POST | `/api/v1/sources/text` | Add text source |
| POST | `/api/v1/sources/faq` | Add FAQ source |
| POST | `/api/v1/sources/upload` | Upload file |
| POST | `/api/v1/sources/{id}/reindex` | Re-process a source |
| POST | `/api/v1/sources/{id}/toggle` | Enable/disable a source |

### Widget (public, no auth)
| Method | Path | Description |
|---|---|---|
| GET | `/api/v1/widget/config/{key}` | Get bot config for widget |
| POST | `/api/v1/widget/session` | Create visitor session |
| POST | `/api/v1/widget/chat` | Send message, returns SSE stream |
| POST | `/api/v1/widget/lead` | Submit lead capture form |

Full interactive docs at `http://localhost:8000/docs`.

---

## Shared Hosting Deployment

Most shared hosts (cPanel, Plesk) support Python applications via **Passenger WSGI**. This guide covers that approach.

### Requirements on the host

- Python 3.11 available (check via SSH: `python3.11 --version`)
- MySQL database (create via cPanel)
- SSH access (required for pip install)
- Ability to set environment variables or upload a `.env` file

### Step 1 — Upload files

Upload the entire `chatbot-platform/services/api/` directory to your host. A good path is:

```
/home/yourusername/chatbot-api/
```

### Step 2 — Create a Python virtual environment via SSH

```bash
ssh user@yourhost.com
cd ~/chatbot-api
python3.11 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### Step 3 — Create the database

In cPanel → MySQL Databases:
1. Create a new database: `youruser_chatbot`
2. Create a database user with a strong password
3. Assign the user to the database with all privileges

### Step 4 — Configure environment

```bash
cp .env.example .env
nano .env   # or use cPanel File Manager
```

Set at minimum:
```env
APP_ENV=production
APP_URL=https://api.yourdomain.com

MYSQL_HOST=127.0.0.1
MYSQL_DATABASE=youruser_chatbot
MYSQL_USER=youruser_dbuser
MYSQL_PASSWORD=your_db_password

ANTHROPIC_API_KEY=sk-ant-...

JWT_SECRET=generate-64-random-chars-here
SESSION_SECRET=generate-64-random-chars-here

ALLOWED_CORS_ORIGINS=https://yourdomain.com,https://admin.yourdomain.com
```

### Step 5 — Run migrations

```bash
source .venv/bin/activate
alembic upgrade head
```

### Step 6 — Create the Passenger entry point

Passenger requires a file called `passenger_wsgi.py` at the app root:

```bash
cat > ~/chatbot-api/passenger_wsgi.py << 'EOF'
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))
os.chdir(os.path.dirname(__file__))

from app.main import app as application
EOF
```

### Step 7 — Set up the Python app in cPanel

1. In cPanel, go to **Setup Python App**
2. Click **Create Application**
3. Set:
   - Python version: `3.11`
   - Application root: `chatbot-api`
   - Application URL: the subdomain/path for your API (e.g. `api.yourdomain.com`)
   - Application startup file: `passenger_wsgi.py`
   - Application entry point: `application`
4. Click **Create**

cPanel will configure Apache/Nginx to proxy requests to your FastAPI app via Passenger.

### Step 8 — Build and deploy the frontend

On your **local machine**, build the frontend assets:

```bash
# Build widget
cd apps/embed-widget
npm run build
# Output: dist/widget.js

# Copy widget to API static folder
cp dist/widget.js ../../services/api/app/static/widget.js

# Build admin dashboard
cd ../admin-web
npm run build
# Output: dist/ folder (static SPA)
```

Upload these to your host:
- `services/api/app/static/widget.js` → already in your uploaded API folder
- `apps/admin-web/dist/` → upload to a web-accessible directory, e.g. `public_html/admin/`

### Step 9 — Configure the admin SPA routing

The admin dashboard is a single-page app — all routes must serve `index.html`. Create `.htaccess` in the admin folder:

```apache
Options -MultiViews
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteRule ^ index.html [QSA,L]
```

### Step 10 — Point the admin app at your API

Before building, set the API URL in `apps/admin-web/.env.production`:

```env
VITE_API_URL=https://api.yourdomain.com
```

Then rebuild the admin and re-upload.

### Step 11 — Verify

1. Visit `https://api.yourdomain.com/docs` — should show OpenAPI UI
2. Visit `https://admin.yourdomain.com` — should show login page
3. Log in, create a bot, add knowledge, get embed code
4. Paste embed code into any page and test the widget

### Notes for shared hosting

- **ChromaDB** stores vector data in `./chroma_data/` by default — set `CHROMA_PERSIST_DIR` to an absolute path outside `public_html`
- **Uploads** are stored in `./uploads/` by default — set `UPLOAD_DIR` similarly
- **Restart the app** after changing `.env` — in cPanel Python App manager, click **Restart**
- If your host does not support Passenger, consider upgrading to a VPS (DigitalOcean, Linode, Hetzner) and using the systemd service in `infra/systemd/chatbot-api.service`

---

## Environment Variables

| Variable | Description | Default |
|---|---|---|
| `APP_ENV` | `development` or `production` | `development` |
| `APP_URL` | Public URL of the API | `http://localhost:8000` |
| `ANTHROPIC_API_KEY` | Anthropic API key | — |
| `ANTHROPIC_MODEL_MAIN` | Default chat model | `claude-sonnet-4-6` |
| `ANTHROPIC_MODEL_ADVANCED` | Advanced model for admin tools | `claude-opus-4-7` |
| `ANTHROPIC_MODEL_FAST` | Fast model for classification | `claude-haiku-4-5-20251001` |
| `MYSQL_HOST` | MySQL host | `127.0.0.1` |
| `MYSQL_PORT` | MySQL port | `3306` |
| `MYSQL_DATABASE` | Database name | `chatbot_platform` |
| `MYSQL_USER` | Database user | `root` |
| `MYSQL_PASSWORD` | Database password | — |
| `JWT_SECRET` | JWT signing secret (min 32 chars) | — |
| `SESSION_SECRET` | Widget session JWT secret (min 32 chars) | — |
| `EMBEDDING_PROVIDER` | `anthropic` or `local` | `anthropic` |
| `CHROMA_PERSIST_DIR` | ChromaDB persistence path | `./chroma_data` |
| `UPLOAD_DIR` | File upload storage path | `./uploads` |
| `MAX_UPLOAD_MB` | Max upload size in MB | `20` |
| `RATE_LIMIT_PER_MINUTE` | Widget chat rate limit per IP | `30` |
| `ALLOWED_CORS_ORIGINS` | Comma-separated allowed origins | `http://localhost:3000,...` |
| `LOG_LEVEL` | `DEBUG`, `INFO`, `WARNING`, `ERROR` | `INFO` |
