#!/bin/bash

# 動画確認用HTMLをlocalhostで開くスクリプト
# 使用方法: ./scripts/open-video.sh [動画名]
# 例: ./scripts/open-video.sh moltbook

VIDEO_NAME=${1:-moltbook}
PORT=8890

echo "🚀 localhostサーバーを起動中..."

# 既存のサーバーがあれば停止
lsof -ti:$PORT | xargs kill -9 2>/dev/null

# outディレクトリに移動してサーバー起動
cd out

# バックグラウンドでサーバー起動
npx serve -l $PORT > /dev/null 2>&1 &
SERVER_PID=$!

echo "✅ サーバー起動完了 (PID: $SERVER_PID, Port: $PORT)"
echo "📂 URL: http://localhost:$PORT/${VIDEO_NAME}.html"

# 少し待ってからブラウザで開く
sleep 2
open "http://localhost:$PORT/${VIDEO_NAME}.html"

echo ""
echo "💡 サーバーを停止する場合: kill $SERVER_PID"
echo "💡 または: lsof -ti:$PORT | xargs kill -9"
