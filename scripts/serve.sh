#!/usr/bin/env bash
# Chạy app trên máy: ./scripts/serve.sh rồi mở http://localhost:8000
# Điện thoại cùng mạng Wi-Fi có thể mở http://<IP-máy-tính>:8000
cd "$(dirname "$0")/.." || exit 1
PORT="${1:-8000}"
echo "Mở http://localhost:$PORT  (Ctrl+C để dừng)"
IP=$(ipconfig getifaddr en0 2>/dev/null) && [ -n "$IP" ] && echo "Trên điện thoại (cùng Wi-Fi): http://$IP:$PORT"
exec python3 -m http.server "$PORT"
