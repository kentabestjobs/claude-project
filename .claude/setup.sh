#!/bin/bash
# ============================================================
# Remotion Skills 自動セットアップスクリプト
#
# .claude フォルダのみの配布から skills-demo/ を自動構築する。
# Claude Code が自動実行、または手動で ./setup.sh で実行可能。
#
# 前提: Node.js 18+ / npm / ffmpeg がインストール済み
# ============================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"
SCAFFOLD_DIR="$SCRIPT_DIR/scaffold"
TARGET_DIR="$PROJECT_ROOT/skills-demo"

echo ""
echo "🎬 Remotion Skills セットアップ開始"
echo "========================================"
echo ""

# --- 前提チェック ---
echo "📋 前提条件チェック..."

if ! command -v node &> /dev/null; then
  echo "❌ Node.js が見つかりません。Node.js 18+ をインストールしてください。"
  echo "   https://nodejs.org/"
  exit 1
fi

NODE_VERSION=$(node -v | sed 's/v//' | cut -d. -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  echo "❌ Node.js 18+ が必要です（現在: $(node -v)）"
  exit 1
fi
echo "  ✅ Node.js $(node -v)"

if ! command -v npm &> /dev/null; then
  echo "❌ npm が見つかりません"
  exit 1
fi
echo "  ✅ npm $(npm -v)"

if ! command -v ffmpeg &> /dev/null; then
  echo "⚠️  ffmpeg が見つかりません。音声処理に必要です。"
  echo "   macOS: brew install ffmpeg"
  echo "   Ubuntu: sudo apt install ffmpeg"
  echo "   続行しますが、TTS音声生成時にエラーが出る可能性があります。"
else
  echo "  ✅ ffmpeg"
fi

echo ""

# --- skills-demo がすでにある場合 ---
if [ -d "$TARGET_DIR" ] && [ -f "$TARGET_DIR/package.json" ]; then
  echo "✅ skills-demo/ はすでに存在します。セットアップ済みです。"
  echo ""
  echo "📂 プロジェクト: $TARGET_DIR"
  echo ""

  # .env チェックだけ行う
  if [ ! -f "$TARGET_DIR/.env" ]; then
    echo "⚠️  .env が未設定です。Claude Code に「APIキーを設定して」と伝えてください。"
  fi
  exit 0
fi

# --- scaffold からコピー ---
echo "📦 プロジェクトを作成中..."

if [ ! -d "$SCAFFOLD_DIR" ]; then
  echo "❌ scaffold が見つかりません: $SCAFFOLD_DIR"
  exit 1
fi

cp -r "$SCAFFOLD_DIR" "$TARGET_DIR"
echo "  ✅ scaffold → skills-demo/ コピー完了"

# --- ディレクトリ作成 ---
echo "📁 ディレクトリ作成..."
mkdir -p "$TARGET_DIR/public/audio"
mkdir -p "$TARGET_DIR/public/generated"
mkdir -p "$TARGET_DIR/public/bgm"
mkdir -p "$TARGET_DIR/out"
mkdir -p "$TARGET_DIR/src/compositions"
echo "  ✅ public/audio, public/generated, public/bgm, out, src/compositions"

# --- デフォルトBGM コピー ---
BGM_SRC="$SCRIPT_DIR/resources/bgm/default-bgm.mp3"
BGM_DST="$TARGET_DIR/public/bgm/bgm.mp3"
if [ -f "$BGM_SRC" ]; then
  cp "$BGM_SRC" "$BGM_DST"
  echo "  ✅ デフォルトBGM → public/bgm/bgm.mp3"
else
  echo "  ⚠️  デフォルトBGM が見つかりません（後で手動配置してください）"
fi

# --- npm install ---
echo ""
echo "📥 npm install 実行中...（少し時間がかかります）"
cd "$TARGET_DIR"
npm install --loglevel=error 2>&1 | tail -3
echo "  ✅ npm install 完了"

# --- .env テンプレートコピー ---
ENV_EXAMPLE="$SCRIPT_DIR/.env.example"
if [ -f "$ENV_EXAMPLE" ] && [ ! -f "$TARGET_DIR/.env" ]; then
  cp "$ENV_EXAMPLE" "$TARGET_DIR/.env"
  echo "  ✅ .env テンプレート配置（APIキーの設定が必要です）"
fi

# --- 完了 ---
echo ""
echo "========================================"
echo "🎉 セットアップ完了！"
echo "========================================"
echo ""
echo "📂 プロジェクト: $TARGET_DIR"
echo ""
echo "📋 次のステップ:"
echo "  1. APIキーを設定する"
echo "     Claude Code に「APIキーを設定して」と伝えるか、"
echo "     skills-demo/.env を直接編集してください。"
echo ""
echo "     必要なAPIキー:"
echo "     - Fish Audio APIキー（TTS音声生成）"
echo "       https://fish.audio/ja/app/api-keys/"
echo "     - fal.ai APIキー（画像生成）"
echo "       https://fal.ai/dashboard/keys"
echo ""
echo "  2. 台本を用意して「動画作って」と伝える"
echo ""
