/**
 * TTS音声生成スクリプト（テンプレート）
 *
 * 動画ごとにPREFIXとlinesを書き換えて使用する。
 * Claude Codeが台本に基づいて自動で書き換える。
 *
 * 機能:
 * - Fish Audio APIでTTS音声を生成
 * - ジェットカット（無音削除）
 * - ボイス別速度変換
 * - フレーム数自動計算
 *
 * 使い方: npm run tts
 */

import * as dotenv from "dotenv";
import * as path from "path";
import * as fs from "fs";
import { execSync } from "child_process";

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const API_KEY = process.env.FISH_AUDIO_API_KEY;
const REFERENCE_ID = process.env.FISH_AUDIO_REFERENCE_ID;
const MODEL = process.env.FISH_AUDIO_MODEL || "s1";
const MAIN_REFERENCE_ID = process.env.FISH_AUDIO_REFERENCE_ID;
const MAIN_VOICE_SPEED = parseFloat(process.env.MAIN_VOICE_SPEED || "1.0");

// ============================================================
// 🔴 ここを動画ごとに書き換える
// ============================================================
const PREFIX = "sample";

const lines = [
  { id: `${PREFIX}-01a`, text: "ここにTTSテキストを入力。句読点を残す。" },
  { id: `${PREFIX}-01b`, text: "漢字混じりのままでOK。ひらがな変換は不要。" },
];
// ============================================================

async function generateTTS() {
  const outputDir = path.resolve(__dirname, "../public/audio");
  if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

  console.log("TTS音声生成を開始...\n");

  for (const line of lines) {
    const outputPath = path.join(outputDir, `${line.id}.mp3`);
    if (fs.existsSync(outputPath)) {
      console.log(`スキップ: ${line.id}`);
      continue;
    }

    console.log(`生成中: ${line.id}`);
    const response = await fetch("https://api.fish.audio/v1/tts", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
        model: MODEL,
      },
      body: JSON.stringify({
        text: line.text,
        reference_id: REFERENCE_ID,
        format: "mp3",
        mp3_bitrate: 128,
        normalize: true,
        latency: "normal",
      }),
    });

    if (!response.ok) {
      console.error(`ERROR ${line.id}: ${await response.text()}`);
      continue;
    }

    fs.writeFileSync(outputPath, Buffer.from(await response.arrayBuffer()));
    console.log(`完了: ${line.id}`);
    await new Promise((r) => setTimeout(r, 500));
  }

  console.log("\nジェットカット（無音削除）を実行...\n");

  const audioFiles = fs
    .readdirSync(outputDir)
    .filter((f) => f.startsWith(PREFIX) && f.endsWith(".mp3"))
    .sort();

  for (const file of audioFiles) {
    const filePath = path.join(outputDir, file);
    const tempPath = filePath.replace(".mp3", "_cut.mp3");
    try {
      execSync(
        `ffmpeg -y -i "${filePath}" -af "silenceremove=stop_periods=-1:stop_duration=0.2:stop_threshold=-40dB" -ar 44100 "${tempPath}" 2>/dev/null`,
        { stdio: "ignore" }
      );
      fs.renameSync(tempPath, filePath);
      console.log(`ジェットカット完了: ${file}`);
    } catch (e) {
      console.error(`ジェットカット失敗: ${file}`);
    }
  }

  if (REFERENCE_ID === MAIN_REFERENCE_ID && MAIN_VOICE_SPEED === 1.0) {
    console.log("\nメインボイス（1.0倍）: 速度変換スキップ\n");
  } else {
    const speed =
      REFERENCE_ID === MAIN_REFERENCE_ID
        ? MAIN_VOICE_SPEED
        : parseFloat(process.env.SUB_VOICE_SPEED || "1.4");
    console.log(`\n速度変換（${speed}倍）開始...\n`);
    for (const file of audioFiles) {
      const filePath = path.join(outputDir, file);
      const tempPath = "/tmp/temp_speed.mp3";
      try {
        execSync(
          `ffmpeg -y -i "${filePath}" -filter:a "atempo=${speed}" "${tempPath}" 2>/dev/null`,
          { stdio: "ignore" }
        );
        fs.renameSync(tempPath, filePath);
        console.log(`速度変換完了: ${file}`);
      } catch (e) {
        console.error(`速度変換失敗: ${file}`);
      }
    }
  }

  console.log("\nフレーム数計算結果:\n");
  console.log("const SCENE_FRAMES: Record<string, number> = {");

  for (const line of lines) {
    const filePath = path.join(outputDir, `${line.id}.mp3`);
    if (!fs.existsSync(filePath)) {
      console.log(`  // "${line.id.replace(`${PREFIX}-`, "")}": ファイルなし`);
      continue;
    }
    try {
      const dur = parseFloat(
        execSync(
          `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${filePath}"`,
          { encoding: "utf-8" }
        ).trim()
      );
      const frames = Math.ceil(dur * 30) + 2;
      console.log(
        `  "${line.id.replace(`${PREFIX}-`, "")}": ${frames},  // ${dur.toFixed(2)}秒`
      );
    } catch (e) {
      console.error(`フレーム計算失敗: ${line.id}`);
    }
  }

  console.log("};\n");
  console.log("全TTS生成が完了しました！");
}

generateTTS().catch(console.error);
