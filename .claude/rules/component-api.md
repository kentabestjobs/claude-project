# コンポーネントAPI正確な使い方（必読）

## 事故履歴

**2026-03-01**: MemoryGuide.tsxで`<SimpleFadeIn>`をchildren wrapperとして使用（`<SimpleFadeIn><AbsoluteFill><img .../></AbsoluteFill></SimpleFadeIn>`）。
実際は`image` propsを受け取る自己完結型コンポーネント。`image`がundefined → 全フレームで`generated/undefined`を読み込み → 719回の404エラー → 動画全体が真っ黒（字幕のみ表示）。
ファイルサイズ26MB→5MBの極端な差で事後判明。レンダリング自体はエラー終了しないため、見逃しやすい。

**2026-03-05**: NanoBanana2.tsx（CNT-00953）で同じSimpleFadeIn children wrapperバグが再発。
concurrency=4とconcurrency=1の両方でレンダリング失敗（`Error loading image with src: http://localhost:3000/public/generated/undefined`）。
SimpleFadeInのソースを確認して`image` prop方式に修正後、3回目のレンダリングで成功（39.2MB）。
**→ 2回目の再発。コンポーネント作成時に必ずcomponent-api.mdを参照すること。**

---

## 🔴🔴🔴 SimpleFadeIn

**ファイル**: `src/components/SimpleFadeIn.tsx`

**API**: `<SimpleFadeIn image="[prefix]-[id].png" />`

- **自己完結型コンポーネント**（childrenは受け取らない）
- `image` prop にファイル名のみ渡す（`generated/` プレフィックスは不要）
- 内部で `staticFile(`generated/${image}`)` → `Img` コンポーネントで表示
- 15フレームかけてopacity 0→1のフェードイン効果

```typescript
// ✅ 正しい使い方
<SimpleFadeIn image={`${PREFIX}-${key}.png`} />

// ❌ 絶対NG: childrenとして画像を渡す
<SimpleFadeIn>
  <AbsoluteFill>
    <img src={staticFile(`generated/${PREFIX}-${key}.png`)} />
  </AbsoluteFill>
</SimpleFadeIn>
// → image prop が undefined → 全フレーム真っ黒
```

**map内での使い方（標準パターン）**:
```typescript
{SCENE_ORDER.map((key) => (
  <Sequence key={key} from={START[key]} durationInFrames={SCENE_FRAMES[key]}>
    <SimpleFadeIn image={`${PREFIX}-${key}.png`} />
    <Audio src={staticFile(`audio/${PREFIX}-${key}.mp3`)} volume={2.2} />
    <ShortsSubtitle text={SUBTITLES[key] || ""} />
  </Sequence>
))}
```

---

## 🔴 レンダリング後のファイルサイズチェック

**動画が真っ黒（画像未読み込み）の場合、ファイルサイズが極端に小さくなる。**

| 状態 | 縦動画100秒の目安 |
|------|-----------------|
| 正常（画像あり） | 20〜40 MB |
| 異常（画像なし・黒画面） | 3〜7 MB |

**レンダリング後チェック**:
```bash
# ファイルサイズ確認
ls -lh out/[動画名].mp4

# 10MB以下なら画像が映っていない可能性大 → フレーム抽出で目視確認
ffmpeg -i out/[動画名].mp4 -vf "select=eq(n\,100)" -vsync vfr /tmp/check.png
open /tmp/check.png
```

---

## 🔴 Remotionレンダリングのエントリポイント

**エントリポイントは `src/index.ts`（`registerRoot`が呼ばれるファイル）**

```bash
# ✅ 正しい
npx remotion render src/index.ts [CompositionId] out/[output].mp4

# ❌ 間違い: Root.tsxはregisterRootを含まない
npx remotion render src/Root.tsx [CompositionId] out/[output].mp4
```

---

## 字幕コンポーネント

### ShortsSubtitle
- **位置**: 上部8%（`top: 8%`）
- **用途**: 縦動画でスタイル別に指定（style-tuning.md参照）
- `<ShortsSubtitle text={SUBTITLES[key] || ""} />`

### CenterSubtitle
- **位置**: 上下中央
- **用途**: 縦動画デフォルト
- `<CenterSubtitle text={SUBTITLES[key] || ""} />`

### MovieSubtitle
- **位置**: 下部中央
- **用途**: 横動画デフォルト
- `<MovieSubtitle text={SUBTITLES[key] || ""} />`
