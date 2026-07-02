# Deployment Guide — bot.waterabundanceafrica.org

This guide deploys the Chatbot Platform on shared hosting at
**https://bot.waterabundanceafrica.org** using terminal (SSH) access.

---

## Architecture on shared hosting

```
https://bot.waterabundanceafrica.org/
  /               → Admin SPA (React)
  /login          → Admin SPA
  /dashboard      → Admin SPA
  /widget.js      → Embeddable widget bundle (static JS)
  /api/v1/...     → FastAPI backend
```

FastAPI serves everything: API routes, admin SPA, and widget.js from
`services/api/static/`. No separate Node.js server is needed in production.

---

## Prerequisites

On your **local machine**:
- Node.js 18+ and npm
- Git

On the **shared hosting server**:
- Python 3.10, 3.11, or 3.12
- MySQL database (create via cPanel → MySQL Databases)
- SSH / terminal access

---

## Step 1 — Build frontend assets locally

Run the build script from the monorepo root (Git Bash on Windows, or any shell):

```bash
cd chatbot-platform
bash infra/scripts/build_production.sh
```

This builds both the admin SPA and the widget bundle, copies them into
`services/api/static/`, and creates `chatbot-deploy.tar.gz`.

---

## Step 2 — Upload to server

Upload the tarball to your home directory on the server:

```bash
# From your local machine:
scp chatbot-deploy.tar.gz YOUR_USER@bot.waterabundanceafrica.org:~/
```

Or use cPanel → File Manager to upload it.

---

## Step 3 — Extract on the server

SSH into the server, then:

```bash
cd ~/bot.waterabundanceafrica.org
tar -xzf ~/chatbot-deploy.tar.gz
```

You should now have `~/bot.waterabundanceafrica.org/chatbot_platform/` with the FastAPI app inside.

---

## Step 4 — Configure the subdomain document root (cPanel)

1. Log in to cPanel
2. Go to **Domains** → **Subdomains** (or **Addon Domains**)
3. Find `bot.waterabundanceafrica.org`
4. Set the **Document Root** to: `chatbot_platform`
   (i.e., `public_html` is NOT used — the app directory IS the document root)

If your host requires a `public_html`-style subdirectory, see the
**Alternative .htaccess proxy** section at the bottom.

---

## Step 5 — Create MySQL database

1. cPanel → **MySQL Databases**
2. Create database: `yourusername_chatbot`
3. Create user: `yourusername_chatbot` with a strong password
4. Add user to database with **All Privileges**

Note the database name, username, and password.

---

## Step 6 — Configure environment

```bash
cd ~/bot.waterabundanceafrica.org/chatbot_platform
cp .env.production.example .env
nano .env   # or: vi .env
```

Fill in every `CHANGE_THIS` value. Key fields:

| Variable | Value |
|---|---|
| `MYSQL_DATABASE` | `yourusername_chatbot` |
| `MYSQL_USER` | `yourusername_chatbot` |
| `MYSQL_PASSWORD` | your chosen password |
| `ANTHROPIC_API_KEY` | from console.anthropic.com |
| `JWT_SECRET` | 64-char random string (see below) |
| `SESSION_SECRET` | 64-char random string (see below) |
| `UPLOAD_DIR` | `/home/waterabu/bot.waterabundanceafrica.org/chatbot_platform/uploads` |
| `CHROMA_PERSIST_DIR` | `/home/waterabu/bot.waterabundanceafrica.org/chatbot_platform/chroma_data` |

Generate random secrets:
```bash
python3 -c "import secrets; print(secrets.token_hex(32))"
```

---

## Step 7 — Install Python dependencies

```bash
cd ~/bot.waterabundanceafrica.org/chatbot_platform
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

---

## Step 8 — Run database migrations

```bash
cd ~/bot.waterabundanceafrica.org/chatbot_platform
source venv/bin/activate
alembic upgrade head
```

---

## Step 9 — Create first admin user

```bash
cd ~/bot.waterabundanceafrica.org/chatbot_platform
source venv/bin/activate
python infra/scripts/create_admin.py
```

Follow the prompts to set email, password, and organization name.

---

## Step 10 — Start the application

Choose **Option A** (uvicorn) or **Option B** (Passenger/cPanel), depending on
what your host supports. Option A is preferred for streaming chat responses.

---

### Option A — uvicorn with Apache proxy (recommended)

This runs FastAPI on port 8001 and Apache proxies all requests to it.
**Requires:** `mod_proxy` and `mod_proxy_http` enabled (ask your host if unsure).


#### Start uvicorn:
```bash
cd ~/bot.waterabundanceafrica.org/chatbot_platform
bash infra/scripts/start_uvicorn.sh
```

Verify it started:
```bash
curl -s http://127.0.0.1:8001/api/v1/widget/config/test 2>&1 | head -5
# Should return a JSON error (not connection refused)
```

#### Add .htaccess to the document root:
```bash
cp ~/bot.waterabundanceafrica.org/chatbot_platform/infra/deploy/htaccess_uvicorn ~/bot.waterabundanceafrica.org/chatbot_platform/.htaccess
```

#### Keep uvicorn alive (cPanel Cron):
Add a cron job in cPanel → **Cron Jobs**:
- Every 5 minutes: `*/5 * * * *`
- Command: `[ -f ~/bot.waterabundanceafrica.org/chatbot_platform/uvicorn.pid ] && kill -0 $(cat ~/bot.waterabundanceafrica.org/chatbot_platform/uvicorn.pid) 2>/dev/null || bash ~/bot.waterabundanceafrica.org/chatbot_platform/infra/scripts/start_uvicorn.sh`

---

### Option B — cPanel Python App (Passenger)

Use this if your host has Passenger enabled but not mod_proxy.

> **Note:** Passenger may buffer SSE, causing chat responses to appear all at
> once instead of streaming token-by-token. This is a Passenger limitation.

1. cPanel → **Setup Python App** → **Create Application**
2. Fill in:
   - **Python version:** 3.11 (or highest available)
   - **Application root:** `chatbot_platform`
   - **Application URL:** `bot.waterabundanceafrica.org`
   - **Application startup file:** `passenger_wsgi.py`
   - **Application Entry point:** `application`
3. Click **Create**
4. cPanel will show a virtualenv activation command — run it in terminal, then install:
   ```bash
   source /home/waterabu/virtualenv/bot.waterabundanceafrica.org/chatbot_platform/3.11/bin/activate
   pip install -r ~/bot.waterabundanceafrica.org/chatbot_platform/requirements.txt
   ```
5. Click **Restart** in cPanel to apply

---

## Step 11 — Verify the deployment

```bash
# Admin panel
curl -I https://bot.waterabundanceafrica.org/
# Should return: HTTP/2 200, Content-Type: text/html

# Widget bundle
curl -I https://bot.waterabundanceafrica.org/widget.js
# Should return: HTTP/2 200, Content-Type: application/javascript

# API health check
curl https://bot.waterabundanceafrica.org/api/v1/auth/me
# Should return: {"detail":"Not authenticated"} (401)
```

Then open https://bot.waterabundanceafrica.org in a browser — you should see
the admin login page.

---

## Step 12 — Set up your first bot

1. Log in at `https://bot.waterabundanceafrica.org/login`
2. Create a workspace and bot
3. Add your domain (`waterabundanceafrica.org`) to the bot's allowed domains
4. Upload knowledge sources
5. Copy the embed snippet from **Bot Settings → Install**

The embed snippet will look like:
```html
<script src="https://bot.waterabundanceafrica.org/widget.js" data-bot="YOUR_BOT_PUBLIC_KEY"></script>
```

---

## Updating the deployment

After making code changes locally:

```bash
# 1. Rebuild (locally)
bash chatbot-platform/infra/scripts/build_production.sh

# 2. Upload the new tarball
scp chatbot-deploy.tar.gz YOUR_USER@bot.waterabundanceafrica.org:~/

# 3. On the server:
cd ~
tar -xzf chatbot-deploy.tar.gz --strip-components=1 -C ~/bot.waterabundanceafrica.org/chatbot_platform

# 4. Reinstall deps if requirements.txt changed:
source ~/bot.waterabundanceafrica.org/chatbot_platform/venv/bin/activate
pip install -r ~/bot.waterabundanceafrica.org/chatbot_platform/requirements.txt

# 5. Run any new migrations:
cd ~/bot.waterabundanceafrica.org/chatbot_platform && alembic upgrade head

# 6. Restart the app:
bash ~/bot.waterabundanceafrica.org/chatbot_platform/infra/scripts/start_uvicorn.sh
# OR for Passenger: cPanel → Python App → Restart
```

---

## Alternative: Subdomain in public_html

If your host requires the subdomain document root to be inside `public_html/`,
create a `public_html/bot/` directory and put the `.htaccess` proxy there:

```
~/public_html/
  bot/
    .htaccess    ← htaccess_uvicorn contents (proxy to port 8001)

~/bot.waterabundanceafrica.org/chatbot_platform/   ← app lives outside public_html
```

This still works as long as uvicorn is running.

---

## Troubleshooting

**Database connection error on startup**
- Confirm MySQL credentials in `.env` are correct
- MySQL host on shared hosting is usually `localhost` or `127.0.0.1`

**`alembic upgrade head` fails: "Can't connect to MySQL server"**
- Verify `MYSQL_HOST`, `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_DATABASE` in `.env`

**`uvicorn: command not found`**
- Always activate the venv first: `source ~/bot.waterabundanceafrica.org/chatbot_platform/venv/bin/activate`

**Chat responses don't stream (all appear at once)**
- This usually means Passenger is buffering. Switch to Option A (uvicorn + proxy)
- Or check that `Transfer-Encoding: chunked` passes through Apache

**Port 8001 "Address already in use"**
- Check if uvicorn is already running: `cat ~/bot.waterabundanceafrica.org/chatbot_platform/uvicorn.pid | xargs ps`
- Kill it: `kill $(cat ~/bot.waterabundanceafrica.org/chatbot_platform/uvicorn.pid)`

**Admin panel shows blank page**
- Check browser console for 404 errors on JS/CSS assets
- Confirm `apps/admin-web` was built and copied: `ls ~/bot.waterabundanceafrica.org/chatbot_platform/static/admin/`

**CORS errors in browser console**
- Add the embedding site to `ALLOWED_CORS_ORIGINS` in `.env` and restart

**SSL certificate**
- Enable free Let's Encrypt SSL in cPanel → **SSL/TLS** → **Let's Encrypt**
- Ensure HTTPS is forced via cPanel or add to `.htaccess`:
  ```apache
  RewriteCond %{HTTPS} off
  RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]
  ```
