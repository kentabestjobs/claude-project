---
name: video-list-viewer
description: 動画一覧を表示する。「動画一覧」「video list」「作った動画」「完成動画」と言われた時に使用。
tools: Bash
model: haiku
---

# 動画一覧ビューワー

動画一覧HTMLを更新してブラウザで開きます。

## トリガーワード

- 動画一覧
- video list
- 作った動画
- 完成動画
- 動画リスト

## 実行手順

```bash
cd skills-demo

# 1. video-index.jsonを最新に（必要な場合）
# 2. 動画一覧HTMLを生成
npm run video-list

# 3. ブラウザで開く
open http://localhost:8890/video-list.html
```

## 表示内容

- **制作中セクション**: in_progressステータスの動画
- **完成動画セクション**: completedステータスの動画
- 各動画カード: ID、タイトル、作成日、サイズ、シーン数
- ページング: 1ページ20件

## 関連コマンド

```bash
# 動画一覧HTML生成
npm run video-list

# サーバー起動（別ターミナル）
npm run open
```
