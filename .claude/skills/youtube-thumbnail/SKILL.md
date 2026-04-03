---
name: youtube-thumbnail
description: YouTubeサムネイルをfal.ai（Gemini 3 Pro）で生成する。テキスト込みの派手なサムネイルを一発生成。「サムネ」「サムネイル」「thumbnail」と言われた時に使用。
argument-hint: [タイトルテキスト]
---

# YouTube サムネイル生成（fal.ai経由）

## 概要

fal.ai経由でGemini 3 Pro Image Previewを使用し、YouTubeサムネイルを生成します。
テキスト込みの画像を一発生成（HTML合成やPuppeteerは不要）。

**出力**: 2752x1536 PNG（fal.ai 2K 16:9）

## 使用方法

### 1. スクリプトの設定を編集

`scripts/generate-thumbnail.ts` の `config` を編集:

```typescript
const config = {
  title: "バズる「実写×アニメ」",      // メインテキスト（大）
  subtitle: "AI動画の作り方",           // サブテキスト（小）
  style: "anime-night-city",           // スタイルプリセット名
  characters: "two cute anime girls",  // キャラクター指定（省略可）
  background: "",                      // 背景指定（省略可・スタイルのデフォルト使用）
  outputFilename: "thumbnail-01.png",  // 出力ファイル名
};
```

### 2. 生成実行

```bash
npm run thumbnail
```

### 3. 確認

```bash
open http://localhost:8890/thumbnails/thumbnail-01.png
```

## スタイルプリセット

| ID | 名前 | 特徴 |
|----|------|------|
| anime-night-city | アニメ夜景 | 都市夜景+アニメキャラ、ネオンライト |
| anime-pastel | アニメパステル | パステルカラー+かわいいキャラ |
| pixel-art-warm | ピクセルアート | 温かみのあるピクセルアート |
| business-dark | ビジネスダーク | ダーク背景+プロフェッショナル |
| tech-gradient | テックグラデ | グラデーション背景+テック感 |
| manga-impact | マンガインパクト | 集中線+漫画風 |
| fire-explosion | 炎エクスプロージョン | 炎+爆発エフェクト |
| kawaii-pop | かわいいポップ | ポップカラー+デコレーション |

**スタイル定義**: `scripts/thumbnail-styles.ts`

## プロンプト構造

サムネイル用プロンプトは以下の構造で組み立てられます:

```
YouTube thumbnail design, eye-catching composition, high contrast,
[STYLE: スタイルプリセットの背景・雰囲気],
[CHARACTERS: キャラクター描写],
[TEXT: bold Japanese text "タイトル" with thick black outline and bright fill color,
 large readable font, text covering prominent area],
professional YouTube thumbnail quality, vibrant saturated colors
```

### テキスト品質のコツ

Gemini 3 Proの日本語テキスト生成は完璧ではないため:

1. **短いテキスト推奨**: 10文字以内が最も安定
2. **カタカナ・漢字混在OK**: 実用レベルで読める
3. **太字・アウトライン指定**: `thick black outline and yellow fill` のように明示
4. **配置指定**: `text at top center` / `text at bottom` で位置を指定
5. **複数行**: メイン+サブで2行まで

### テキストが崩れた場合

1. プロンプトのテキスト部分を微調整して再生成
2. 文字数を減らす
3. それでもダメなら手動で文字入れ（Canva等）

## 出力先

```
out/thumbnails/
├── thumbnail-01.png
├── thumbnail-02.png
└── ...
```

## 環境変数

```bash
FAL_KEY=your_fal_api_key_here
```

## コスト

- 1枚あたり: 約$0.15（2K解像度）
- 複数パターン生成推奨（3〜5枚生成して最良のものを選ぶ）

## APIエラー時の対応

| エラー | 原因 | 対応 |
|--------|------|------|
| Forbidden / Exhausted balance | 残高切れ | https://fal.ai/dashboard/billing でチャージ |
| Rate limit | 連続リクエスト | 数秒待って再試行 |
| Invalid API key | キー無効 | キーを再発行 |
