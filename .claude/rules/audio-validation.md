---
paths:
  - "src/compositions/**/*.tsx"
  - "src/videos/**/*.tsx"
---

# Remotion 音声検証ルール（2026年2月3日版）

## 🔴🔴🔴 最重要: 音声ファイルのパス

```
⚠️ Remotionは public/audio から音声を読む
   out/audio を変換しても効果なし！
```

**staticFile()の参照先**: `public/` ディレクトリ

## 🔴 playbackRate使用禁止！

**RemotionのplaybackRateには既知の問題があり、音声が途切れる原因になる**

### 正しいワークフロー

```bash
# 1. TTS生成（public/audioに保存）
npm run tts

# 2. public/audioの音声を1.4倍速に変換（必須！）
for file in public/audio/[prefix]-*.mp3; do
  ffmpeg -y -i "$file" -filter:a "atempo=1.4" "/tmp/temp.mp3" && mv "/tmp/temp.mp3" "$file"
done

# 3. 検証（public/audio基準）
npm run validate:audio src/compositions/[Component].tsx

# 4. コンポーネント作成（playbackRate使用禁止）
```

### 禁止パターン

```typescript
// ❌ 禁止: playbackRateを使用
<Audio
  src={staticFile("audio/scene.mp3")}
  playbackRate={1.4}  // ← これが音声途切れの原因！
/>

// ✅ 正しい: 事前変換した音声を使用
<Audio
  src={staticFile("audio/scene.mp3")}
  volume={2.2}
  // playbackRateは使わない
/>
```

### フレーム数計算（変換後）

```
フレーム数 = Math.ceil(変換後の音声秒数 * 30) + 5
```

## 検証コマンド（レンダリング前必須）

```bash
npm run validate:audio src/compositions/[コンポーネント名].tsx
```

### ステータス判定

| マージン | ステータス | アクション |
|---------|-----------|-----------|
| < 0 | ❌ エラー | **レンダリング中止** |
| 0〜4 | ⚠️ 警告 | フレーム数を増やす |
| ≥ 5 | ✅ OK | レンダリング可能 |

## チェックリスト

レンダリング前に以下を確認:

- [ ] `npm run tts`（generate-tts.ts内蔵の速度変換）で音声変換済み
- [ ] `npm run validate:audio` で全シーン ✅ OK
- [ ] コンポーネントにplaybackRateが**ない**ことを確認
- [ ] SCENE_FRAMESが変換スクリプトの出力値と一致

## 参照

- 音声変換スクリプト: `scripts/convert-audio-speed.ts`
- 検証スクリプト: `scripts/validate-audio-frames.ts`
- CLAUDE.md: 音声処理ワークフロー
- simple-manga-video SKILL: 音声処理ワークフロー
