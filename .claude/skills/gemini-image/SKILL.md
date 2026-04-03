---
name: gemini-image
description: fal.ai経由でGemini 3 Pro画像を生成する。背景素材、サムネイル、エフェクト素材の自動生成に使用。「画像生成」「背景作って」「サムネ作成」と言われた時に使用。
argument-hint: [prompt]
---

# Gemini 3 Pro 画像生成（fal.ai経由）

## 概要
fal.ai経由でGemini 3 Pro Image Previewを使用し、2K解像度の画像を生成します。

## 🔴 スタイルカタログ（v3: 日本カルチャー特化版）

**スタイルは動画ごとにカタログから選択。ユーザー未指定なら必ず聞く。**
**⚠️ ユーザーが事前指定済み（「全部実写で」「#27で」等）の場合はカタログ確認スキップ可。**

- **カタログHTML**: `.claude/resources/style-catalog.html` → http://localhost:8890/style-catalog.html
- **スタイル定義**: `.claude/resources/style-catalog.md`（30種）
- **サンプル生成**: `npm run style-samples`（5並行処理・初回のみ）
- **サンプル画像**: `.claude/resources/style-samples/style-XX.jpg`
- **リファレンス画像**: `絵のタッチ参考/style-catalog/style-XX.png`

### スタイル一覧（30種・全て日本人前提）

| # | カテゴリ | スタイル |
|---|---------|---------|
| 1-3 | お気に入り | ピクセルアート（暖色/寒色/ダーク） |
| 4 | お気に入り | アニメ風 |
| 5 | お気に入り | アイソメトリック |
| 6 | お気に入り | カワイイ |
| 7 | お気に入り | 絵本風 |
| 8 | お気に入り | 劇場版アニメ |
| 9 | お気に入り | ゲームCG |
| 10 | お気に入り | 浮世絵 |
| 11 | お気に入り | 水墨画 |
| 12 | お気に入り | ローポリ3D |
| 13-16 | アキバ系 | 萌え / アイドル / コスプレ / ちびキャラ |
| 17-18 | ギャル系 | ポップ / ストリート |
| 19 | 日本アニメ | クラシック |
| 20-21 | 深夜アニメ | ファンタジー / 日常系 |
| 22-23 | ポップカルチャー | 原宿ポップ / 渋谷カルチャー |
| 24-30 | 実写 | シネマティック / ポートレート / ストリートスナップ / ドラマチック / ソフトフォーカス / ネオン夜景 / ドキュメンタリー |

### 使用方法（3定数体制: STYLE + CHAR + シーンプロンプト）

```typescript
// 🔴🔴🔴 カタログのプロンプトをそのまま使うのは禁止！
// カタログ = 絵のタッチ参考。画風+視覚効果だけ抽出してSTYLEを組む。

// ❌ NG: カタログそのまま → 全シーン同じ絵
const STYLE = catalogStyle.prompt; // 禁止！

// ❌ NG: 削りすぎ → 一貫性ゼロ、スタイルの個性が消える
const STYLE = "colorful anime illustration, clean lineart, vivid colors"; // 汎用的すぎ

// ✅ OK: 画風 + スタイルの個性を作る視覚効果
const STYLE = "bright anime illustration, sparkle and glitter effects, vivid saturated colors, clean cel shading, high-key dramatic lighting";

// 🔴🔴🔴 CHAR定数でキャラクターを固定（全シーン共通 → 同一人物が登場）
const CHAR = "a young Japanese woman with long pastel-pink hair in twin tails, " +
  "bright emerald green eyes, " +
  "wearing a white cropped hoodie with neon-blue circuit-pattern accents " +
  "and a short black pleated skirt, same character in every scene";

// シーンごとのプロンプト
const prompt = `${NO_TEXT}, ${STYLE}, ${CHAR}, [シーン固有のアクション・背景]`;
```

**3定数体制**: STYLE（画風）+ CHAR（キャラ外見）+ シーンプロンプト（状況）
**CHARなしは禁止**: キャラ定義なしだと全シーン別人になる
**画角制御**: ANTI_ROTATIONが自動付与（STYLEに入れない）
**詳細**: `.claude/rules/image-generation.md` のスタイル適用ルール参照

## ⚠️ 超重要: 画像にテキストを入れない

```typescript
const NO_TEXT = "CRITICAL: NO TEXT, NO LETTERS, NO WORDS, NO NUMBERS, NO WRITING, NO LABELS, NO CAPTIONS anywhere in the image, pure illustration only";
```

## 環境変数

```bash
FAL_KEY=your_fal_api_key_here
```

### APIキーの取得方法
1. https://fal.ai/dashboard/keys にアクセス
2. 「Add Key」→ キー名入力 → スコープ: **API** → 「Create Key」

## API仕様（fal.ai経由）

```typescript
import { fal } from "@fal-ai/client";

fal.config({ credentials: process.env.FAL_KEY });

const result = await fal.subscribe("fal-ai/gemini-3-pro-image-preview", {
  input: {
    prompt: "your prompt here",
    aspect_ratio: "9:16",  // 🔴 デフォルトは縦！横動画の場合のみ "16:9"
    resolution: "2K",
    num_images: 1,
    output_format: "png",
  },
});
const imageUrl = result.data.images[0].url;
```

### 解像度
| サイズ | 説明 |
|--------|------|
| 1K | 低解像度 |
| 2K | ✅ 推奨（動画用） |
| 4K | 高解像度（コスト高） |

### アスペクト比
`21:9, 16:9, 3:2, 4:3, 5:4, 1:1, 4:5, 3:4, 2:3, 9:16`

### ⚠️ APIエラー時の対応

| エラー | 原因 | 対応 |
|--------|------|------|
| Forbidden / Exhausted balance | 残高切れ | **即チャージを促す**: https://fal.ai/dashboard/billing |
| Rate limit | 連続リクエスト | 数秒待って再試行 |
| Invalid API key | キー無効 | キーを再発行 |

## 出力先
```
public/generated/
```
