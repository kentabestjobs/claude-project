---
name: video-numbering
description: 動画に通し番号を付与し、video-index.jsonを更新する。
tools: Read, Write, Bash
model: haiku
---

# 動画通し番号管理

動画の通し番号（VID-XXX形式）を管理し、インデックスファイルを更新します。

## 通し番号形式

`VID-001`, `VID-002`, ... `VID-999`

## video-index.json構造

```json
{
  "videos": [
    {
      "id": "VID-001",
      "name": "fukugyou-full",
      "title": "副業はやめろ",
      "script": "台本ファイル名.md",
      "mp4": "動画ファイル名.mp4",
      "html": "HTMLファイル名.html",
      "createdAt": "2026-01-28",
      "duration": 180,
      "scenes": 25,
      "status": "completed"
    }
  ],
  "nextId": 16,
  "lastUpdated": "2026-02-04"
}
```

## 新規動画追加手順

1. video-index.jsonを読み込む
2. nextIdを使って新しいIDを生成
3. 動画情報を追加
4. nextIdをインクリメント
5. lastUpdatedを更新
6. ファイルを保存

## 動画一覧HTML更新

```bash
npm run video-list
```

## ステータス

- `completed`: 完成・公開可能
- `in_progress`: 制作中
- `draft`: 下書き・未着手
