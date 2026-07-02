#!/usr/bin/env bash
# Start uvicorn as a background process on shared hosting.
# Uses port 8001. Apache proxies to it via .htaccess.
APP_DIR="$HOME/chatbot_platform"
PID_FILE="$APP_DIR/uvicorn.pid"
LOG_FILE="$APP_DIR/logs/uvicorn.log"

# Stop existing process if running
if [ -f "$PID_FILE" ]; then
  OLD_PID=$(cat "$PID_FILE")
  if kill -0 "$OLD_PID" 2>/dev/null; then
    echo "Stopping existing uvicorn (PID $OLD_PID)..."
    kill "$OLD_PID"
    sleep 2
  fi
  rm -f "$PID_FILE"
fi

echo "Starting uvicorn on 127.0.0.1:8001..."
cd "$APP_DIR"
source venv/bin/activate

nohup uvicorn app.main:app \
  --host 127.0.0.1 \
  --port 8001 \
  --workers 2 \
  --log-level warning \
  >> "$LOG_FILE" 2>&1 &

echo $! > "$PID_FILE"
echo "Started (PID $(cat $PID_FILE)). Log: $LOG_FILE"
