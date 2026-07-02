#!/usr/bin/env bash
# Run this locally (Windows Git Bash / WSL / Mac / Linux) before deploying.
# It builds the frontend assets and copies them into the API's static directory,
# then creates a deployment tarball ready for upload.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
API_DIR="$ROOT/services/api"
STATIC_DIR="$API_DIR/app/static"

echo "==> Building frontend assets..."
cd "$ROOT"

# Build embed widget
echo "    Building embed-widget..."
npm run build --workspace=apps/embed-widget

# Build admin SPA
echo "    Building admin-web..."
npm run build --workspace=apps/admin-web

echo "==> Copying assets to API static directory..."
mkdir -p "$STATIC_DIR/admin"

# Widget bundle → /widget.js
cp "$ROOT/apps/embed-widget/dist/widget.js" "$STATIC_DIR/widget.js"
echo "    Copied widget.js"

# Admin SPA → /static/admin/
rm -rf "$STATIC_DIR/admin"
cp -r "$ROOT/apps/admin-web/dist" "$STATIC_DIR/admin"
echo "    Copied admin build"

echo ""
echo "==> Creating deployment tarball..."
TARBALL="$ROOT/chatbot-deploy.tar.gz"

# Pack only what the server needs (exclude local venv, caches, uploads, chroma)
tar -czf "$TARBALL" \
  --exclude='services/api/.venv' \
  --exclude='services/api/venv' \
  --exclude='services/api/__pycache__' \
  --exclude='services/api/app/__pycache__' \
  --exclude='services/api/chroma_data' \
  --exclude='services/api/uploads' \
  --exclude='services/api/.env' \
  --exclude='node_modules' \
  --exclude='.git' \
  -C "$ROOT" \
  services/api

echo ""
echo "Done! Deployment package: $TARBALL"
echo ""
echo "Next steps:"
echo "  1. Upload chatbot-deploy.tar.gz to your server (scp or cPanel File Manager)"
echo "  2. On the server: follow the instructions in DEPLOY.md"
