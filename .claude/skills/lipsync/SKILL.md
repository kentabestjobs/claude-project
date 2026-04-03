---
name: lipsync
description: 静止画+音声からリップシンク動画を生成する。fal.ai VEED Fabric 1.0使用。「リップシンク」「口パク」「しゃべる動画」「トーキングヘッド」と言われた時に使用。
argument-hint: [image-prefix]
---

# リップシンク動画生成（fal.ai VEED Fabric 1.0）

## 概要

静止画1枚 + 音声ファイル → 口が動くリップシンク動画を生成します。
既存のマンガ動画ワークフロー（画像+TTS）の画像を「しゃべる動画」にアップグレードできます。

## API仕様

| 項目 | 内容 |
|------|------|
| プロバイダー | fal.ai |
| モデル | `veed/fabric-1.0` |
| 入力 | 静止画（jpg/png）+ 音声（mp3） |
| 出力 | MP4動画（リップシンク済み） |
| 解像度 | 480p / 720p |
| アスペクト比 | 9:16, 16:9, 1:1 等（入力画像に準拠） |
| フレームレート | 25fps（Remotionは30fps → 変換必要） |
| 最大尺 | 制限なし（長いほど時間がかかる） |

## コスト

| 解像度 | コスト/秒 | 30秒動画 | 60秒動画 | 90秒動画 |
|--------|----------|---------|---------|---------|
| 480p | $0.08/秒 | $2.40 | $4.80 | $7.20 |
| 720p | $0.15/秒 | $4.50 | $9.00 | $13.50 |

**⚠️ 通常の画像生成（$0.15/枚）より大幅にコストが高い。事前にユーザーにコスト提示必須。**

## 環境変数

```bash
# fal.ai APIキー（画像生成と共通）
FAL_KEY=your_fal_api_key
```

## 生成速度

| 解像度 | 10秒の動画生成にかかる時間 |
|--------|------------------------|
| 480p | 約1.5分 |
| 720p | 約5分 |

**例**: 20シーン×平均3秒 = 60秒動画
- 480p: 約9分
- 720p: 約30分

## 使い方

### 単体使用（画像+音声 → リップシンク動画）

```bash
npm run lipsync
```

### マンガ動画ワークフローとの統合

通常のSTEP 1（画像+TTS生成）の後にリップシンク生成を追加:

```
STEP 1: スタイル選択 + 素材生成（従来通り）
  → 画像生成（fal.ai Gemini）
  → TTS生成（Fish Audio）

STEP 1.5: リップシンク生成（オプション・ユーザーが「リップシンクで」と指定した場合のみ）
  → 画像 + 音声 → VEED Fabric 1.0 → MP4クリップ生成
  → Remotionコンポーネントで <Img> → <OffthreadVideo> に差し替え

STEP 2〜3: 従来通り
```

## スクリプトテンプレート（generate-lipsync.ts）

```typescript
import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";
import { fal } from "@fal-ai/client";
import { execSync } from "child_process";

dotenv.config({ path: path.resolve(__dirname, "../.env") });
fal.config({ credentials: process.env.FAL_KEY });

const PREFIX = "xx"; // 動画固有のプレフィックス
const RESOLUTION = "480p"; // "480p" or "720p"

// リップシンク対象シーン（エンディングは除外）
const SCENES = [
  "01a", "01b", "01c",
  "02a", "02b", "02c",
  // ... エンディング以外の全シーン
];

async function generateLipsync() {
  const imageDir = path.resolve(__dirname, "../public/generated");
  const audioDir = path.resolve(__dirname, "../public/audio");
  const outputDir = path.resolve(__dirname, "../public/lipsync");
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  console.log(`🎭 リップシンク生成開始: ${SCENES.length}シーン（${RESOLUTION}）\n`);

  for (const scene of SCENES) {
    const outputPath = path.join(outputDir, `${PREFIX}-${scene}.mp4`);

    if (fs.existsSync(outputPath)) {
      console.log(`⏭️  スキップ: ${PREFIX}-${scene}`);
      continue;
    }

    const imagePath = path.join(imageDir, `${PREFIX}-${scene}.png`);
    const audioPath = path.join(audioDir, `${PREFIX}-${scene}.mp3`);

    if (!fs.existsSync(imagePath) || !fs.existsSync(audioPath)) {
      console.error(`❌ ファイル不足: ${PREFIX}-${scene}`);
      continue;
    }

    console.log(`🎭 生成中: ${PREFIX}-${scene}`);

    try {
      // 画像と音声をfal.aiにアップロード
      const imageUrl = await fal.storage.upload(fs.readFileSync(imagePath));
      const audioUrl = await fal.storage.upload(fs.readFileSync(audioPath));

      const result = await fal.subscribe("veed/fabric-1.0", {
        input: {
          image_url: imageUrl,
          audio_url: audioUrl,
          resolution: RESOLUTION,
        },
        logs: true,
      });

      // 動画をダウンロード
      const videoUrl = result.data.video.url;
      const response = await fetch(videoUrl);
      const buffer = await response.arrayBuffer();
      fs.writeFileSync(outputPath, Buffer.from(buffer));

      console.log(`✅ 完了: ${PREFIX}-${scene}`);

      await new Promise((r) => setTimeout(r, 1000));
    } catch (err) {
      console.error(`❌ エラー: ${PREFIX}-${scene}`, err);
    }
  }

  // 25fps → 30fps変換（Remotion互換）
  console.log("\n🔄 フレームレート変換（25fps → 30fps）...\n");
  for (const scene of SCENES) {
    const inputPath = path.join(outputDir, `${PREFIX}-${scene}.mp4`);
    const tempPath = path.join(outputDir, `${PREFIX}-${scene}_30fps.mp4`);

    if (!fs.existsSync(inputPath)) continue;

    try {
      execSync(
        `ffmpeg -y -i "${inputPath}" -r 30 -c:v libx264 -preset fast -crf 18 -an "${tempPath}" 2>/dev/null`,
        { stdio: "ignore" }
      );
      fs.renameSync(tempPath, inputPath);
      console.log(`🔄 30fps変換完了: ${PREFIX}-${scene}`);
    } catch (e) {
      console.error(`⚠️  変換失敗: ${PREFIX}-${scene}`);
    }
  }

  console.log("\n✅ 全リップシンク生成が完了しました！");
}

generateLipsync().catch(console.error);
```

## Remotionコンポーネントでの使い方

### 通常版（静止画）→ リップシンク版への差し替え

```tsx
// ❌ 通常版: 静止画
import { Img, staticFile } from "remotion";
<Img src={staticFile(`generated/${PREFIX}-${id}.png`)}
  style={{ width: "100%", height: "100%", objectFit: "cover" }} />

// ✅ リップシンク版: 動画クリップ
import { OffthreadVideo, staticFile } from "remotion";
<OffthreadVideo
  src={staticFile(`lipsync/${PREFIX}-${id}.mp4`)}
  style={{ width: "100%", height: "100%", objectFit: "cover" }}
  muted  // 音声はAudioコンポーネントから出すのでミュート
/>
```

### クロスフェード対応版

```tsx
{/* リップシンク動画レイヤー（Sequence外で描画） */}
{IMAGE_SCENES.map((id) => {
  const start = START[id];
  const dur = SCENE_FRAMES[id];
  if (frame < start || frame >= start + dur + FADE) return null;
  const opacity = interpolate(frame, [start, start + FADE], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill key={`vid-${id}`} style={{ opacity }}>
      <OffthreadVideo
        src={staticFile(`lipsync/${PREFIX}-${id}.mp4`)}
        style={{ width: "100%", height: "100%", objectFit: "cover" }}
        muted
        startFrom={0}
      />
    </AbsoluteFill>
  );
})}
```

## コスト比較（通常 vs リップシンク）

### 60秒動画（15シーン）の場合

| 項目 | 通常版 | リップシンク版（480p） |
|------|--------|---------------------|
| 画像生成 | $2.25（15枚×$0.15） | $2.25（同じ） |
| TTS生成 | $0.30 | $0.30（同じ） |
| リップシンク | - | **$4.80**（60秒×$0.08） |
| **合計** | **$2.55** | **$7.35** |

**リップシンクは通常版の約3倍のコスト。事前にユーザーに確認必須。**

## 出力先

```
public/lipsync/    # リップシンク動画クリップ（Remotion参照元）
out/lipsync/       # 確認用コピー
```

## 制限事項と注意点

1. **解像度**: 最大720p（通常の画像は2K → 画質は下がる）
2. **フレームレート**: 元は25fps → 30fpsに変換が必要
3. **生成時間**: 480pでも1シーンあたり1〜2分かかる
4. **コスト**: 通常版の約3倍
5. **品質**: キャラクターの顔が正面を向いていないと口の動きが不自然になりやすい
6. **アニメ調**: イラスト系スタイル（#1〜#23）では品質が落ちる場合がある。実写系（#24〜#30）推奨

## エラー対処

| エラー | 原因 | 対応 |
|--------|------|------|
| Forbidden / Exhausted balance | 残高切れ | https://fal.ai/dashboard/billing でチャージ |
| Rate limit | 連続リクエスト | 数秒待って再試行 |
| Invalid image | 画像形式不正 | jpg/pngで再保存 |
| 口の動きが不自然 | 顔が正面でない | 画像を再生成（正面向き指定） |

## 参考リンク

- [VEED Fabric 1.0](https://fal.ai/models/veed/fabric-1.0)
- [VEED Fabric 1.0 ブログ](https://blog.fal.ai/veed-fabric-1-0-on-fal-turn-any-image-into-a-talking-video/)
- [fal.ai Dashboard](https://fal.ai/dashboard)
