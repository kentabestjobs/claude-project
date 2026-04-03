---
name: fish-audio-tts
description: Fish Audio APIで日本語音声を生成する。ナレーション、セリフ、読み上げに使用。「音声生成」「TTS」「ナレーション作って」と言われた時に使用。
argument-hint: [text]
---

# Fish Audio TTS 音声生成

## 概要

Fish Audio APIを使用して高品質な日本語音声を生成します。

## 環境変数

**🔴 `.env` の場所: `skills-demo/.env`**（プロジェクトルートではない）

```
FISH_AUDIO_API_KEY=your_api_key
FISH_AUDIO_REFERENCE_ID=your_reference_id       # メインボイス
FISH_AUDIO_VOICE_SUB=your_sub_voice_id           # サブボイス（オプション）
FISH_AUDIO_MODEL=s1
MAIN_VOICE_SPEED=1.0                             # メインボイス速度（デフォルト1.0）
SUB_VOICE_SPEED=1.4                              # サブボイス速度（デフォルト1.4）
FAL_KEY=your_fal_api_key                         # fal.ai 画像生成
```

## 利用可能なモデル

| モデルID | 特徴 | 推奨用途 |
|----------|------|---------|
| `s1` | **最新・最高品質** | **推奨（現在使用中）** |
| `speech-1.6` | 安定版 | 汎用 |
| `speech-1.5` | レガシー | 互換性 |

## 最重要ルール

### 1. TTSテキストは漢字混じりでそのまま渡す

**Fish Audioは漢字を正しく読むため、平仮名変換は不要**

```typescript
// ✅ OK: 漢字混じりテキストをそのまま渡す
{ id: "js-01a", text: "35歳以上の人、聞いてほしい。AI時代において、あなたは「弱者」です。" }

// ❌ NG: 平仮名に変換する（不要）
{ id: "js-01a", text: "35さいいじょうのひと、きいてほしい。えーあいじだいにおいて、あなたは じゃくしゃ です。" }
```

**変換ルール:**
- 漢字 → そのまま（Fish Audioが正しく読む）
- 英語/略語 → そのまま or カタカナ（AI→AI or エーアイ、どちらもOK）
- 数字 → そのまま（93%、35歳 等）
- カタカナ → そのまま
- 句読点 → 残す（自然なポーズになる）

### 2. 多義読み漢字はひらがな化

Fish Audioは漢字を正しく読むが、**多義読み漢字は誤読することがある**。
詳細は `.claude/rules/pronunciation-patterns.md` 参照。

| 漢字 | 誤読 | 対処 |
|------|------|------|
| 正しく | まさしく | 「ただしく」にひらがな化 |
| 生の思考 | せいのしこう | 「ありのままの思考」に言い換え |
| 行った | ぎょうった | 「おこなった」or「いった」を明示 |

### 3. 句読点の扱い

**読み文字（TTS用テキスト）**: 句読点「、。」を残す
**字幕テロップ（動画表示用テキスト）**: 読み文字の短縮版（キーワード中心・句読点なし・フィラー削除）

```typescript
const scene = {
  id: "scene-01",
  tts: "思いついたアイデア、すぐメモしたいって思うこと、あるよね。",  // ✅ 完全な文章・句読点あり
  subtitle: "アイデアをすぐメモ"   // ✅ 短縮テロップ（核心キーワードのみ）
};
```

### 4. 1シーン = 1MP3（音ズレ防止）

シーンごとにMP3を分割して生成する。

## 🔴🔴🔴 感情マーカー禁止（2026年2月16日更新）

**Fish Audioは感情マーカー `(happy)` `(determined)` `(break)` 等をそのまま音声として読み上げてしまう。TTSテキストに感情タグを一切入れないこと。**

```typescript
// ❌ 禁止: 感情タグがそのまま「デターミンド」等と読み上げられる
{ text: "(determined) 最強の弱者は、最強の生存者。" }
{ text: "(excited)(confident) しかもこのコピー、(break) 「未来のシミュレーション」ができる。" }

// ✅ 正しい: プレーンテキストのみ
{ text: "最強の弱者は、最強の生存者。" }
{ text: "しかもこのコピー、「未来のシミュレーション」ができる。" }
```

**台本に感情タグが含まれていた場合**: TTSテキスト作成時に全て除去する

### 旧ルール（廃止）
以下の機能は理論上存在するが、実際にはタグがそのまま読み上げられるため使用禁止:
- 感情マーカー（happy, sad, angry等）
- トーンマーカー（whispering, soft tone等）
- 効果音マーカー（laughing, sighing等）
- 特殊マーカー（break, breath等）
- `normalize: false` 設定

## Prosody制御（速度・音量）

APIパラメーターで話速と音量を調整可能。

| パラメーター | 範囲 | デフォルト | 説明 |
|------------|------|----------|------|
| `prosody.speed` | 0.5〜2.0 | 1.0 | 話速（1.0=通常） |
| `prosody.volume` | -20〜20 | 0 | 音量（dB単位） |

```typescript
// API bodyに追加
body: JSON.stringify({
  text: "テキスト",
  reference_id: REFERENCE_ID,
  prosody: { speed: 1.0, volume: 0 },  // 必要な場合のみ
  // ...
})
```

**注意**: マンガ動画では話速はffmpegで1.4倍速変換するため、`prosody.speed`は1.0のままでOK。

## API仕様

### エンドポイント
```
POST https://api.fish.audio/v1/tts
```

### リクエスト形式

```typescript
const response = await fetch("https://api.fish.audio/v1/tts", {
  method: "POST",
  headers: {
    "Authorization": `Bearer ${API_KEY}`,
    "Content-Type": "application/json",
    "model": MODEL,  // "s1"
  },
  body: JSON.stringify({
    text: "読み上げテキスト",
    reference_id: REFERENCE_ID,
    format: "mp3",
    mp3_bitrate: 128,
    normalize: false,  // 🔴 感情マーカー使用時は必ずfalse
    latency: "normal",
  }),
});
```

### パラメーター詳細

| パラメーター | 説明 | デフォルト | 選択肢 |
|------------|------|----------|--------|
| text | 読み上げテキスト | - | - |
| reference_id | ボイスモデルID | - | fish.audioで選択 |
| format | 出力形式 | mp3 | wav/pcm/mp3/opus |
| mp3_bitrate | MP3ビットレート | 128 | 64/128/192 |
| temperature | 表現の多様性 | 0.7 | 0-1 |
| top_p | サンプリング多様性 | 0.7 | 0-1 |
| normalize | テキスト正規化 | true | true/false |
| latency | 品質-速度トレードオフ | normal | low/balanced/normal |
| prosody.speed | 話速 | 1.0 | 0.5-2.0 |

## 利用可能なボイス

| ID | 名前 | 用途 | 倍速変換 |
|----|------|------|---------|
| `FISH_AUDIO_REFERENCE_ID` | メインボイス | **メイン（デフォルト）** | **デフォルト1.0倍（変換なし）** |
| `FISH_AUDIO_VOICE_SUB` | サブボイス | サブ | デフォルト1.4倍速に変換 |

- メイン = `FISH_AUDIO_REFERENCE_ID`（`skills-demo/.env`で設定）
- サブ = `FISH_AUDIO_VOICE_SUB`（`skills-demo/.env`で設定）
- **メインボイスはデフォルト1.0倍（速度変換不要）。サブボイスはデフォルト1.4倍速に変換。**
- **速度設定は `skills-demo/.env` の `MAIN_VOICE_SPEED` / `SUB_VOICE_SPEED` で変更可能**
- **generate-tts.ts内でボイス判定し自動で速度変換をスキップ/適用する**

ボイス一覧: https://fish.audio/ja/

## 使用方法

### 1. スクリプト実行
```bash
npm run tts
```

### 2. 自動フレーム計算
実行後、自動的にフレーム数が表示される:
```
📊 音声長さ一覧:
  scene-01: 5.04秒 → 157フレーム
  scene-02a: 4.21秒 → 132フレーム
  ...
```

### 3. generate-tts.ts テンプレート（統合ワークフロー）

**generate-tts.ts は以下を全て自動実行する:**
1. TTS生成（Fish Audio API）
2. ジェットカット（無音部分削除）
3. ボイス別速度変換（メインボイス: スキップ / サブボイス: 1.4倍速）
4. フレーム数計算（ffprobe → `Math.ceil(秒数 * 30) + 5`）

**→ 別途 `npm run audio:speed` を実行する必要はない（二重変換の原因になる）**

**⚠️ 既存ファイルスキップ注意**: `fs.existsSync` で既存ファイルをスキップするため、速度変更時は全ファイル削除が必須:
```bash
rm -f public/audio/[prefix]-*.mp3  # 全削除してから実行
npm run tts
```

```typescript
import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";
import { execSync } from "child_process";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const API_KEY = process.env.FISH_AUDIO_API_KEY;
const REFERENCE_ID = process.env.FISH_AUDIO_REFERENCE_ID;
const MODEL = process.env.FISH_AUDIO_MODEL || "s1";

const PREFIX = "xx";  // 動画固有のプレフィックス

const lines = [
  { id: `${PREFIX}-01a`, text: "漢字混じりテキストをそのまま" },
  // シーンごとに分割して記述
];

async function generateTTS() {
  const outputDir = path.resolve(__dirname, "../public/audio");
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  // TTS生成
  for (const line of lines) {
    const outputPath = path.join(outputDir, `${line.id}.mp3`);
    if (fs.existsSync(outputPath)) { console.log(`⏭️ スキップ: ${line.id}`); continue; }

    const response = await fetch("https://api.fish.audio/v1/tts", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
        "model": MODEL,
      },
      body: JSON.stringify({
        text: line.text,
        reference_id: REFERENCE_ID,
        format: "mp3",
        mp3_bitrate: 128,
        normalize: false,  // 🔴 感情マーカー使用時は必ずfalse
        latency: "normal",
      }),
    });

    if (!response.ok) { console.error(`❌ ${line.id}: ${await response.text()}`); continue; }
    fs.writeFileSync(outputPath, Buffer.from(await response.arrayBuffer()));
    await new Promise(r => setTimeout(r, 500));
  }

  // ジェットカット（無音削除）
  const audioFiles = fs.readdirSync(outputDir).filter(f => f.startsWith(PREFIX) && f.endsWith(".mp3"));
  for (const file of audioFiles) {
    const filePath = path.join(outputDir, file);
    const tempPath = filePath.replace(".mp3", "_cut.mp3");
    try {
      execSync(`ffmpeg -y -i "${filePath}" -af "silenceremove=stop_periods=-1:stop_duration=0.2:stop_threshold=-40dB" -ar 44100 "${tempPath}" 2>/dev/null`, { stdio: "ignore" });
      fs.renameSync(tempPath, filePath);
    } catch {}
  }

  // ボイス別速度変換（メインボイスはスキップ）
  const MAIN_REFERENCE_ID = process.env.FISH_AUDIO_REFERENCE_ID;
  if (REFERENCE_ID !== MAIN_REFERENCE_ID) {
    for (const file of audioFiles) {
      const filePath = path.join(outputDir, file);
      const tempPath = "/tmp/temp_speed.mp3";
      try {
        execSync(`ffmpeg -y -i "${filePath}" -filter:a "atempo=1.4" "${tempPath}" 2>/dev/null`, { stdio: "ignore" });
        fs.renameSync(tempPath, filePath);
      } catch {}
    }
  }

  // フレーム数計算
  console.log("\nconst SCENE_FRAMES = {");
  for (const line of lines) {
    const filePath = path.join(outputDir, `${line.id}.mp3`);
    if (!fs.existsSync(filePath)) continue;
    try {
      const dur = parseFloat(execSync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${filePath}"`, { encoding: "utf-8" }).trim());
      const frames = Math.ceil(dur * 30) + 5;
      console.log(`  "${line.id.replace(`${PREFIX}-`, "")}": ${frames},`);
    } catch {}
  }
  console.log("};");
}

generateTTS().catch(console.error);
```

## 出力先
```
public/audio/
```

## エラー対処

| エラー | 原因 | 対応 |
|--------|------|------|
| 401 Unauthorized | APIキー無効 | https://fish.audio/ja/app/api-keys/ で再発行 |
| 402 Payment Required | 残高不足 | https://fish.audio/ja/app/billing/ でチャージ |
| 429 Rate Limit | 連続リクエスト | 数秒待って再試行 |

## ジェットカット（無音削除）

TTS生成後に無音部分をカット:

```bash
for f in public/audio/[prefix]-*.mp3; do
  ffmpeg -y -i "$f" -af "silenceremove=stop_periods=-1:stop_duration=0.2:stop_threshold=-40dB" -ar 44100 "${f%.mp3}_cut.mp3" 2>/dev/null
  mv "${f%.mp3}_cut.mp3" "$f"
done
```

## Remotionとの連携

```typescript
<Audio src={staticFile("audio/scene-01a.mp3")} volume={2.2} />
```

## 参考リンク

- [Fish Audio](https://fish.audio/ja/)
- [Fish Audio API Documentation](https://docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech)
- [Fish Audio Dashboard](https://fish.audio/ja/app/billing/)
- [APIキー管理](https://fish.audio/ja/app/api-keys/)
