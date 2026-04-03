#!/usr/bin/env npx tsx
/**
 * Audio-Frame Validator v2
 * public/audioの音声長とコンポーネントのフレーム数を検証
 *
 * 使用方法:
 *   npx tsx scripts/validate-audio-frames.ts [コンポーネントファイル.tsx]
 *   npm run validate:audio [コンポーネントファイル.tsx]
 */

import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

const FPS = 30;
const SAFETY_MARGIN = 5;

interface ValidationResult {
  sceneId: string;
  audioFile: string;
  audioDuration: number;
  requiredFrames: number;
  allocatedFrames: number;
  margin: number;
  status: 'ok' | 'warning' | 'error';
  message: string;
}

function getAudioDuration(audioPath: string): number {
  try {
    const result = execSync(
      `ffprobe -v quiet -show_entries format=duration -of csv=p=0 "${audioPath}"`,
      { encoding: 'utf-8' }
    );
    return parseFloat(result.trim());
  } catch {
    return 0;
  }
}

function calculateRequiredFrames(durationSeconds: number): number {
  return Math.ceil(durationSeconds * FPS) + SAFETY_MARGIN;
}

function extractFrameConfig(tsxPath: string): Map<string, number> {
  const content = fs.readFileSync(tsxPath, 'utf-8');
  const frameMap = new Map<string, number>();

  const sceneFramesMatch = content.match(/const SCENE_FRAMES\s*=\s*\{([^}]+)\}/s);
  if (sceneFramesMatch) {
    const entries = sceneFramesMatch[1].matchAll(/"(\w+)":\s*(\d+)/g);
    for (const match of entries) {
      frameMap.set(match[1], parseInt(match[2], 10));
    }
  }

  return frameMap;
}

function detectAudioPrefix(audioDir: string, tsxPath: string): string | null {
  // 1. コンポーネントソースから staticFile("audio/XX-") のprefixを直接読み取り
  const content = fs.readFileSync(tsxPath, 'utf-8');
  const srcMatch = content.match(/staticFile\([`"']audio\/([a-z0-9]+-)/);
  if (srcMatch) {
    const srcPrefix = srcMatch[1];
    const srcFiles = fs.readdirSync(audioDir).filter(f => f.startsWith(srcPrefix) && f.endsWith('.mp3'));
    if (srcFiles.length > 0) return srcPrefix;
  }

  // 1.5. PREFIXリテラルから直接読み取り
  const prefixMatch = content.match(/const PREFIX\s*=\s*["']([a-z0-9]+)["']/);
  if (prefixMatch) {
    const litPrefix = prefixMatch[1] + '-';
    const litFiles = fs.readdirSync(audioDir).filter(f => f.startsWith(litPrefix) && f.endsWith('.mp3'));
    if (litFiles.length > 0) return litPrefix;
  }

  // 2. コンポーネント名からkebab変換で推測
  const componentName = path.basename(tsxPath, '.tsx');
  const kebab = componentName.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
  const prefix = kebab.split('-')[0] + '-';

  const files = fs.readdirSync(audioDir).filter(f => f.startsWith(prefix) && f.endsWith('.mp3'));
  if (files.length > 0) return prefix;

  // 3. フォールバック: 既存mp3から最頻出prefixを検出
  const allFiles = fs.readdirSync(audioDir).filter(f => f.endsWith('.mp3'));
  if (allFiles.length === 0) return null;

  const match = allFiles[0].match(/^([a-z0-9]+-)/);
  return match ? match[1] : null;
}

function validateAudioFrames(tsxPath: string): ValidationResult[] {
  const results: ValidationResult[] = [];

  // プロジェクトルートを探す
  let projectRoot = path.dirname(tsxPath);
  while (projectRoot !== '/' && !fs.existsSync(path.join(projectRoot, 'package.json'))) {
    projectRoot = path.dirname(projectRoot);
  }

  // **重要**: public/audioを使用（Remotionが参照するディレクトリ）
  const audioDir = path.join(projectRoot, 'public', 'audio');

  if (!fs.existsSync(audioDir)) {
    console.error(`❌ 音声ディレクトリが見つかりません: ${audioDir}`);
    process.exit(1);
  }

  const prefix = detectAudioPrefix(audioDir, tsxPath);
  if (!prefix) {
    console.error('❌ 音声ファイルが見つかりません');
    process.exit(1);
  }

  const frameConfig = extractFrameConfig(tsxPath);

  for (const [sceneId, allocatedFrames] of frameConfig) {
    const audioFile = path.join(audioDir, `${prefix}${sceneId}.mp3`);

    if (!fs.existsSync(audioFile)) {
      results.push({
        sceneId,
        audioFile: `${prefix}${sceneId}.mp3`,
        audioDuration: 0,
        requiredFrames: 0,
        allocatedFrames,
        margin: 0,
        status: 'warning',
        message: '⚠️ 音声ファイルなし'
      });
      continue;
    }

    const duration = getAudioDuration(audioFile);
    const required = calculateRequiredFrames(duration);
    const margin = allocatedFrames - required;

    let status: 'ok' | 'warning' | 'error' = 'ok';
    let message = '✅ OK';

    if (margin < 0) {
      status = 'error';
      message = `❌ 音声途切れ! 不足: ${Math.abs(margin)}フレーム`;
    } else if (margin < SAFETY_MARGIN) {
      status = 'warning';
      message = `⚠️ 危険: 余裕${margin}フレーム`;
    }

    results.push({
      sceneId,
      audioFile: `${prefix}${sceneId}.mp3`,
      audioDuration: duration,
      requiredFrames: required,
      allocatedFrames,
      margin,
      status,
      message
    });
  }

  return results;
}

function printResults(results: ValidationResult[]): void {
  console.log('\n📊 Audio-Frame Validation Report (public/audio基準)');
  console.log(`   安全マージン: ${SAFETY_MARGIN}フレーム\n`);

  console.log('┌─────────┬──────────┬──────────┬──────────┬─────────┬────────────────────────────┐');
  console.log('│ Scene   │ Duration │ Required │ Allocated│ Margin  │ Status                     │');
  console.log('├─────────┼──────────┼──────────┼──────────┼─────────┼────────────────────────────┤');

  for (const r of results) {
    const sceneCol = r.sceneId.padEnd(7);
    const durationCol = r.audioDuration.toFixed(2).padStart(8);
    const requiredCol = String(r.requiredFrames).padStart(8);
    const allocatedCol = String(r.allocatedFrames).padStart(8);
    const marginCol = String(r.margin).padStart(7);
    const statusCol = r.message.padEnd(26);

    console.log(`│ ${sceneCol} │ ${durationCol} │ ${requiredCol} │ ${allocatedCol} │ ${marginCol} │ ${statusCol} │`);
  }

  console.log('└─────────┴──────────┴──────────┴──────────┴─────────┴────────────────────────────┘\n');

  const errors = results.filter(r => r.status === 'error');
  const warnings = results.filter(r => r.status === 'warning');

  if (errors.length > 0) {
    console.log(`❌ エラー: ${errors.length}件（音声が途切れる）`);
    errors.forEach(r => console.log(`   - ${r.sceneId}: ${r.message}`));
    console.log('\n   修正方法:');
    console.log('   1. SCENE_FRAMESの値を増やす');
    console.log('   2. 計算式: Math.ceil(音声秒数 * 30) + 5\n');
  }

  if (warnings.length > 0) {
    console.log(`⚠️ 警告: ${warnings.length}件`);
    warnings.forEach(r => console.log(`   - ${r.sceneId}: ${r.message}`));
  }

  if (errors.length === 0 && warnings.length === 0) {
    console.log('✅ 全シーン正常です\n');
  }

  // 正しいSCENE_FRAMES設定を出力
  if (errors.length > 0) {
    console.log('\n📋 修正後のSCENE_FRAMES（コピー用）:\n');
    console.log('const SCENE_FRAMES = {');
    for (const r of results) {
      const correctFrames = r.requiredFrames > 0 ? r.requiredFrames : r.allocatedFrames;
      console.log(`  "${r.sceneId}": ${correctFrames},`);
    }
    console.log('};');
  }

  process.exit(errors.length > 0 ? 1 : 0);
}

// メイン実行
const tsxFile = process.argv[2];

if (!tsxFile) {
  console.log('使用方法: npx tsx scripts/validate-audio-frames.ts [コンポーネント.tsx]');
  console.log('例: npx tsx scripts/validate-audio-frames.ts src/compositions/AgiCourse.tsx');
  process.exit(1);
}

const absolutePath = path.isAbsolute(tsxFile) ? tsxFile : path.join(process.cwd(), tsxFile);

if (!fs.existsSync(absolutePath)) {
  console.error(`❌ ファイルが見つかりません: ${absolutePath}`);
  process.exit(1);
}

const results = validateAudioFrames(absolutePath);
printResults(results);
