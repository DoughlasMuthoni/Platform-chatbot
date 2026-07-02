#!/usr/bin/env bash
# Run this on the shared hosting server after uploading the tarball.
# Usage: bash setup_server.sh
set -euo pipefail

APP_DIR="$HOME/chatbot_platform"

echo "==> Setting up Chatbot Platform at $APP_DIR"

# Create required directories
mkdir -p "$APP_DIR/uploads"
mkdir -p "$APP_DIR/chroma_data"
mkdir -p "$APP_DIR/logs"
mkdir -p "$APP_DIR/static/admin"

# Check Python version
PYTHON=$(command -v python3.11 || command -v python3.12 || command -v python3.10 || command -v python3)
echo "==> Using Python: $($PYTHON --version)"

# Create virtual environment
echo "==> Creating virtual environment..."
$PYTHON -m venv "$APP_DIR/venv"
source "$APP_DIR/venv/bin/activate"

# Install dependencies
echo "==> Installing Python dependencies..."
pip install --upgrade pip
pip install -r "$APP_DIR/requirements.txt"

echo ""
echo "==> Setup complete."
echo ""
echo "Next steps:"
echo "  1. Copy .env.production.example to .env and fill in all values:"
echo "       cp $APP_DIR/.env.production.example $APP_DIR/.env"
echo "       nano $APP_DIR/.env"
echo ""
echo "  2. Run database migrations:"
echo "       cd $APP_DIR && source venv/bin/activate"
echo "       alembic upgrade head"
echo ""
echo "  3. Create the first admin user:"
echo "       python infra/scripts/create_admin.py"
echo ""
echo "  4. Start the server (see DEPLOY.md for both options):"
echo "       # Option A — uvicorn direct:"
echo "       bash $APP_DIR/infra/scripts/start_uvicorn.sh"
echo ""
echo "       # Option B — cPanel Python App (Passenger):"
echo "       Set startup file to passenger_wsgi.py in cPanel"
