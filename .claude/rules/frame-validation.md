---
paths:
  - "src/compositions/**/*.tsx"
  - "src/Root.tsx"
---

# フレーム数検証ガイド（2026年2月4日作成）

## 最重要: Root.tsxとコンポーネントのフレーム数一致

**Root.tsxのdurationInFramesとSCENE_FRAMESの合計が一致しないと、最後が真っ黒になる**

### 問題の症状

- エンディングの白文字が表示されない
- 動画の最後が真っ黒のまま終わる
- Remotionプレビューでは見えるのにMP4では見えない

### 原因

```typescript
// Root.tsx
<Composition
  id="MyVideo"
  durationInFrames={2877}  // ← この値が
  ...
/>

// コンポーネント
const SCENE_FRAMES = { ... };
// 合計: 2823  // ← この値と一致しない
// → 最後の54フレームが黒のまま
```

### 検証方法（レンダリング前に必須）

```bash
# 1. SCENE_FRAMESの合計を計算
node -e "
const SCENE_FRAMES = {
  '01a': 124, '01b': 142, // ... コンポーネントからコピー
};
const total = Object.values(SCENE_FRAMES).reduce((a, b) => a + b, 0);
console.log('SCENE_FRAMES合計:', total);
"

# 2. Root.tsxのdurationInFramesを確認
grep -B2 -A2 'durationInFrames' src/Root.tsx | grep -A2 '[コンポーネント名]'

# 3. 一致しなければRoot.tsxを修正
```

### 修正方法

```bash
# Root.tsxのdurationInFramesを修正
sed -i '' 's/durationInFrames={古い値}/durationInFrames={新しい値}/' src/Root.tsx
```

## 🔴 エンディング廃止（2026年2月25日）

**黒背景+白文字のエンディングシーンは廃止。台本の最終読み上げシーンで動画を終了する。**
renderBlackScene() 関数は不要。全シーンが画像+音声+字幕で構成される。

## 🔴 速度変更時のSCENE_FRAMES全更新（2026年2月10日追加）

**音声速度を変更した場合（例: 1.4x → 1.0x）、全シーンのフレーム数が大幅に変わる**

例: A2a2aKenpoで1.4x→1.0xに変更した場合:
- 旧合計: 4455フレーム（1.4倍速時）
- 新合計: 6062フレーム（1.0倍時）
- **差分: +1607フレーム（+36%）**

**必須手順**:
1. generate-tts.ts の出力から全SCENE_FRAMES値をコピー
2. コンポーネントの SCENE_FRAMES を全て置換（部分更新NG）
3. Root.tsx の durationInFrames を新しい合計に更新
4. 合計値が一致することを確認

## ⚠️ validate-audio-frames.ts の prefix 検出問題（2026年2月10日追加）

**public/audio に複数動画の音声ファイルが混在すると、自動prefix検出が失敗する場合がある**

**回避方法**: generate-tts.ts のフレーム数出力を直接使用する（ffprobe計算済み）

## チェックリスト

- [ ] SCENE_FRAMESの合計を計算した
- [ ] Root.tsxのdurationInFramesと比較した
- [ ] 不一致があれば修正した
- [ ] エンディング廃止: 黒背景シーンを追加していない
- [ ] **速度変更後は SCENE_FRAMES を全て更新した**（2026年2月10日追加）
