---
paths:
  - "src/**/*.tsx"
---

# シンプルマンガ動画ルール

## 最重要
- **1シーン = 1画像**（使い回し禁止）
- **MovieSubtitle使用**（下部中央固定字幕）
- **🔴 字幕テロップは読み文字の短縮版**（全文コピー禁止・キーワード中心・句読点なし）
- **🔴 画像スタイルは毎回カタログから選択**（`npm run style-samples` → `style-catalog.html`）

## 字幕（MovieSubtitle）

```tsx
<MovieSubtitle text="字幕テキスト" />
<MovieSubtitle text="改行も\nできる" />
```

## 音声

```tsx
<Audio src={staticFile("bgm/bgm.mp3")} volume={0.08} loop />
<Audio src={staticFile("audio/rg-01a.mp3")} volume={2.2} />
```

## ファイル命名規則（衝突防止）

**動画ごとに一意のプレフィックスを付ける**

```
❌ NG: scene-01a.mp3（他動画と衝突）
✅ OK: rg-01a.mp3（RemotionGuide）、ntg-01a.mp3（NoteTakingGrowth）
```

## 画像スタイル（毎回選択）

**🔴 動画ごとに異なるスタイルを使用。制作開始前にスタイルカタログで選択。**

```bash
npm run style-samples  # 30種サンプル生成（初回のみ）
# → .claude/resources/style-catalog.html で確認・選択
```

選択肢: ピクセルアート暖色/寒色/ダーク、水彩画、油絵、アニメ風、フラットデザイン、ローポリ3D、鉛筆スケッチ、黒板チョーク、浮世絵、ポップアート、ミニマリスト、ステンドグラス、ペーパークラフト、ネオングロー、ビンテージポスター、アメコミ、印象派、アイソメトリック、カワイイ、フィルムノワール、ヴェイパーウェイブ、ガッシュ、クレイアニメ、フォトリアル、アールデコ、絵本風、コラージュ、サイバーパンク

## 🔴 台本・読み文字に英語禁止

**ナレーション・字幕に英語フレーズを入れない。固有名詞はカタカナ表記にする。**

```
❌ NG: "YouTube" "note" "AI tool development"
✅ OK: "ユーチューブ" "ノート" "AIツール開発"
```

## 🔴 字幕位置はスタイルごとに異なる

**スタイルによって字幕の配置が変わる。** `.claude/rules/style-tuning.md` の「字幕位置マップ」を参照。
- **上部8%（ShortsSubtitle）**: デフォルト
- **上下中央（CenterSubtitle）**: 顔が上部に来るスタイル（#9 ゲームCG等）

**字幕帯の余白は `padding: 30px 0`（細め）をデフォルトとする。**

## 🔴 クロスフェード（画像トランジション）

**画像間のトランジションはクロスフェードを使用（黒挟みNG）。**

**実装方法**: 画像レイヤーをSequenceの外に出し、`useCurrentFrame()` + `interpolate` で制御。
次の画像が前の画像の上にフェードインで重なることでクロスフェードを実現する。

```tsx
const FADE = 15; // クロスフェード 15フレーム（0.5秒）

// 画像はSequenceの外で描画（クロスフェードのため）
{IMAGE_SCENES.map((id) => {
  const start = START[id];
  const dur = SCENE_FRAMES[id];
  if (frame < start || frame >= start + dur + FADE) return null;
  const opacity = interpolate(frame, [start, start + FADE], [0, 1], {
    extrapolateLeft: "clamp", extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill key={`img-${id}`} style={{ opacity }}>
      <Img src={staticFile(`generated/${prefix}-${id}.png`)}
        style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </AbsoluteFill>
  );
})}

// 音声+字幕はSequence内に残す
{SCENE_ORDER.map((id) => (
  <Sequence key={id} from={START[id]} durationInFrames={SCENE_FRAMES[id]}>
    <Audio ... />
    <CenterSubtitle text={SUBTITLES[id]} />
  </Sequence>
))}
```

**❌ 旧方式（黒挟み）**: `SimpleFadeIn`をSequence内で使用 → シーン間で一度黒くなる
**✅ 新方式（クロスフェード）**: 画像をSequence外で描画 → なめらかに次の画像に切り替わる

## 絶対禁止

- KenBurnsImage, spring, FloatingParticles
- 同じ画像を複数シーンで使う

## HTMLテンプレート

**`.claude/templates/` に4種のテンプレートを格納。CSS/JSは固定、`DATA`ブロックのみ書き換える。**

| テンプレート | 用途 | ファイル |
|------------|------|---------|
| preview | レンダリング前プレビュー | `.claude/templates/preview.html` |
| subtitle-review | 字幕レビュー | `.claude/templates/subtitle-review.html` |
| fix-check | 修正差分チェック | `.claude/templates/fix-check.html` |
| completion | 完成動画HTML | `.claude/templates/completion.html` |

## 制作フロー

```
1. npm run tts
2. npm run image
3. 🔴 プレビューHTML生成（preview-[動画名].html）← テンプレート使用・必須！
   → 全シーン一覧: 画像 + 読み文字(青) + 字幕(オレンジ) + 音声再生
   → OK/NGボタン + 連続再生 + 速度選択(1x/1.5x/2x)
   → ユーザーにURL提示して確認を待つ
4. コンポーネント作成（クロスフェード方式）
5. npx remotion render
6. 完成動画HTML生成（テンプレート使用） + HTTP経由で確認（MP4は開かない）
```

**⚠️ プレビュー確認をスキップしてレンダリングに進むのは禁止**
