/**
 * 画像生成スクリプト（テンプレート）
 *
 * 動画ごとにPREFIX、STYLE、CHAR、imagesを書き換えて使用する。
 * Claude Codeが台本とスタイル選択に基づいて自動で書き換える。
 *
 * 3定数体制:
 * - STYLE: 画風・塗り・色味
 * - CHAR: 主人公キャラの外見定義（全シーン共通）
 * - シーンプロンプト: そのシーンの状況・アクション・背景
 *
 * 使い方: npm run image
 */

import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";
import { fal } from "@fal-ai/client";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

fal.config({ credentials: process.env.FAL_KEY });

// ============================================================
// 🔴 ここを動画ごとに書き換える
// ============================================================
const PREFIX = "sample";

const NO_TEXT =
  "CRITICAL: NO TEXT, NO LETTERS, NO WORDS, NO NUMBERS, NO WRITING, NO LABELS, NO CAPTIONS anywhere in the image, pure illustration only";

// STYLE: スタイルカタログから選択した画風
const STYLE = "cinematic photography style, dramatic lighting, shallow depth of field";

// CHAR: 主人公キャラの外見定義（全シーン共通で統一）
const CHAR = "a 30-year-old Japanese man with short black hair, wearing a dark blue suit";

const images = [
  {
    prompt: `${NO_TEXT}, ${STYLE}, ${CHAR}, standing in a modern office, looking at a computer screen, portrait orientation vertical composition`,
    filename: `${PREFIX}-01a.png`,
  },
  {
    prompt: `${NO_TEXT}, ${STYLE}, ${CHAR}, walking through a busy city street at night, neon lights reflecting, portrait orientation vertical composition`,
    filename: `${PREFIX}-01b.png`,
  },
];
// ============================================================

async function generateImages() {
  const outputDir = path.resolve(__dirname, "../public/generated");
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  console.log(`画像生成開始: ${images.length}枚\n`);

  const BATCH_SIZE = 5;
  for (let i = 0; i < images.length; i += BATCH_SIZE) {
    const batch = images.slice(i, i + BATCH_SIZE);

    await Promise.all(
      batch.map(async (img) => {
        const outputPath = path.join(outputDir, img.filename);
        if (fs.existsSync(outputPath)) {
          console.log(`スキップ: ${img.filename}`);
          return;
        }
        console.log(`生成中: ${img.filename}`);
        try {
          const result = await fal.subscribe("fal-ai/gemini-3-pro-image-preview", {
            input: {
              prompt: img.prompt,
              aspect_ratio: "9:16",
              resolution: "2K",
              num_images: 1,
              output_format: "png",
            },
          });
          const imageUrl = result.data.images[0].url;
          const response = await fetch(imageUrl);
          const buffer = await response.arrayBuffer();
          fs.writeFileSync(outputPath, Buffer.from(buffer));
          console.log(`完了: ${img.filename}`);
        } catch (err) {
          console.error(`エラー: ${img.filename}`, err);
        }
      })
    );
  }

  console.log("\n全画像生成が完了しました！");
}

generateImages().catch(console.error);
