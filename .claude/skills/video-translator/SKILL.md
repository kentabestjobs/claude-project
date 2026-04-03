---
name: video-translator
description: 海外の動画を日本語に翻訳・吹き替えするスキル。Twitter/YouTubeの動画対応。「翻訳動画」「吹き替え」「英語動画を日本語に」と言われた時に使用。
tools: Read, Write, Edit, Bash, Glob
model: sonnet
permissionMode: acceptEdits
skills:
  - fish-audio-tts
---

# 動画翻訳スキル

## トリガー
- 「Twitterの動画を日本語化して」
- 「この動画を日本語吹き替えで」
- 「英語動画を翻訳して」
- 「翻訳動画を確認して」

## 保存場所

**必ずここに保存**: `翻訳動画/`

## 制作フロー（5ステップ）

### Step 1: 元動画の分析
1. 元動画を視聴（字幕 or 音声から内容把握）
2. 動画の長さ、セクション数をカウント
3. 出典・作者情報を記録

### Step 2: 日本語台本作成
1. 元の英語台本または音声内容を日本語に翻訳
2. 文ごとに分割（シーンベース）
3. 自然な日本語に調整

### Step 3: 音声生成
1. `fish-audio-tts` スキルで音声生成
2. ジェットカット実施（無音削除）

### Step 4: 動画合成
1. 元動画の音声を日本語音声に置き換え
2. ffmpegで合成

```bash
ffmpeg -i original.mp4 -i japanese_audio.m4a \
  -c:v copy -map 0:v:0 -map 1:a:0 \
  -shortest japanese.mp4
```

### Step 5: 翻訳フォルダに保存
1. `/翻訳動画/` に全ファイルを保存
2. metadata.json を作成（出典記録）

## ファイル構成

```
翻訳動画/
├── [platform]_video.mp4           # 元動画
├── [platform]_video_japanese.mp4  # 日本語吹き替え版
├── japanese_script.txt            # 日本語台本
├── japanese_audio.m4a             # 日本語音声
├── [platform]_audio.txt           # 元の音声書き起こし（参考）
└── segments/                      # 音声セグメント（分割版）
```

## metadata.json 形式

```json
{
  "original_url": "https://twitter.com/...",
  "platform": "Twitter",
  "original_creator": "@username",
  "original_language": "English",
  "target_language": "Japanese",
  "translated_date": "2026-02-03",
  "duration_seconds": 45,
  "notes": "AIがパソコンを遠隔操作するデモ動画"
}
```

## 命名規則

| ファイル | 命名 |
|---------|------|
| 元動画 | `[platform]_video.mp4` |
| 翻訳版 | `[platform]_video_japanese.mp4` |
| 台本 | `japanese_script.txt` |
| 音声 | `japanese_audio.m4a` |

## 確認方法

```bash
cd 翻訳動画
npx serve -l 8891 &
open http://localhost:8891/[platform]_video_japanese.mp4
```

## 関連スキル
- `fish-audio-tts`: 日本語音声生成
