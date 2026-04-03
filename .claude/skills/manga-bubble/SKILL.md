# Manga Bubble Skill

Remotionで漫画風の吹き出しを作成するスキル。**横書きモード推奨**。

## 使用タイミング

- 「吹き出し作って」「漫画風」「テロップ」と言われた時
- 漫画動画制作時

## 横書きモード（推奨）

**横書きは読みやすく、位置の自由度が高い。デフォルトで使用する。**

```tsx
<RectBubble
  text={"キーメッセージを\n2-3行で表示"}
  x={900}
  y={100}
  horizontal  // ← 横書きモード
  size="M"
/>
```

### 横書き位置バリエーション（1920×1080）

```tsx
const HORIZONTAL_POS = {
  TOP_LEFT:    { x: 150, y: 100 },    // 左上
  TOP_CENTER:  { x: 600, y: 100 },    // 中央上
  TOP_RIGHT:   { x: 950, y: 100 },    // 右上
  MID_LEFT:    { x: 150, y: 400 },    // 左中央
  MID_CENTER:  { x: 600, y: 400 },    // 中央
  MID_RIGHT:   { x: 950, y: 400 },    // 右中央
  BTM_LEFT:    { x: 150, y: 650 },    // 左下
  BTM_CENTER:  { x: 600, y: 650 },    // 中央下
  BTM_RIGHT:   { x: 950, y: 650 },    // 右下
};
```

### 横書きサイズ（大きめ設定）

| サイズ | fontSize | 用途 |
|--------|----------|------|
| S | 58px | 1-2行 |
| M | 52px | 2-4行（推奨）|
| L | 46px | 4行以上 |

---

## 縦書きモード（従来）

## 吹き出し選択ルール（重要）

| 内容 | 吹き出し | 備考 |
|------|---------|------|
| **ナレーション・説明** | RectBubble（四角） | 状況説明、解説 |
| **通常セリフ** | OvalBubble（丸） | キャラの発言 |
| **感情セリフ** | ギザギザ吹き出し | 怒り、驚き等（未実装→RectBubbleで代用） |
| **心の声** | ThoughtBubble（モコモコ） | モノローグ |

## 吹き出しスタイルルール

1. **センテンスはひとまとめ**: 細切れNG、1文は1吹き出し
2. **登場エフェクトなし**: delay=0、spring不要
3. **枠線は太め**: strokeWidth=4以上

## ⚠️ 改行処理（重要・バグ対策）

**テキスト内の`\n`は明示的に`<br />`に変換して表示。**

### 問題
JSX属性で`text="...\n..."`と書くと、`\n`は実際の改行文字ではなく
**文字列リテラル（バックスラッシュ+n）**として扱われる。

### 解決策
MangaBubble.tsxで正規表現を使い、両方のパターンを改行として処理：

```tsx
// HorizontalTextコンポーネント内部
// 実際の改行(\n)と文字列リテラル(\\n)の両方に対応
const lines = text.split(/\n|\\n/);

{lines.map((line, i) => (
  <React.Fragment key={i}>
    {line}
    {i < lines.length - 1 && <br />}
  </React.Fragment>
))}
```

**使用例:**
```tsx
// ✅ OK: \nで改行される（JSX属性でそのまま書ける）
<RectBubble
  text="1行目のテキスト\n2行目のテキスト"
  horizontal
/>
// → 1行目のテキスト
//    2行目のテキスト
```

## 吹き出しコンポーネント

### インポート

```tsx
import { RectBubble, OvalBubble, ThoughtBubble } from "./MangaBubble";
```

### 1. RectBubble（四角形吹き出し）

```tsx
<RectBubble
  text="テキスト"
  x={1200}      // 左からの位置
  y={130}       // 上からの位置
  scale={1.2}   // サイズ倍率
  delay={0}     // エフェクトなし
/>
```

**用途**: ナレーション、状況説明

### 2. OvalBubble（楕円形吹き出し）

```tsx
<OvalBubble
  text="セリフ"
  x={230}
  y={350}
  scale={1.2}
  delay={0}
  tailDirection="right"  // "left" | "right" | "bottom"
/>
```

**用途**: キャラクターの通常セリフ

### 3. ThoughtBubble（思考吹き出し）

```tsx
<ThoughtBubble
  text="心の声"
  x={768}
  y={400}
  scale={1.2}
  delay={0}
/>
```

**用途**: キャラクターの心の声、モノローグ

## セーフエリア配置システム（はみ出し防止）

### 配置定数

```tsx
// セーフエリア（1920×1080）- 吹き出しがはみ出さない範囲
const SAFE = {
  left: 230,      // 左端
  right: 1200,    // 右端（長文用）/ 1550（短文10文字以下）
  top: 130,       // 上端
  bottom: 500,    // 下端 ★重要: 650だとはみ出る！
};
```

**下辺注意**: y=650は吹き出しが画面下からはみ出る。**y=500以下**を使用。

### 3パターン配置（推奨）

```tsx
// 短いテキスト（10文字以下）
const SHORT_POSITIONS = [
  { x: 1550, y: 130 },  // 右上
  { x: 230, y: 350 },   // 左中
  { x: 1550, y: 500 },  // 右下（y=650→500に修正）
];

// 長いテキスト（11文字以上）
const LONG_POSITIONS = [
  { x: 1200, y: 130 },  // 中央右上
  { x: 230, y: 350 },   // 左中
  { x: 1200, y: 500 },  // 中央右下
];
```

## 5パターン配置システム（右→左読み専用）

縦書きは右から左に読むため、**右起点パターンのみ**使用。

```tsx
// 5パターンの配置（右から左へ流れる）
const PATTERNS: { x: number; y: number }[][] = [
  // パターン1: 三角（右起点）
  [
    { x: 1550, y: 130 },   // 右上
    { x: 230, y: 350 },    // 左中
    { x: 1200, y: 500 },   // 右下（中央寄り）
  ],
  // パターン2: Z字（右起点）
  [
    { x: 1550, y: 130 },   // 右上
    { x: 230, y: 200 },    // 左上
    { x: 1200, y: 500 },   // 右下
  ],
  // パターン3: 逆V字（右起点）
  [
    { x: 1550, y: 130 },   // 右上
    { x: 768, y: 500 },    // 中央下
    { x: 230, y: 130 },    // 左上
  ],
  // パターン4: 対角線（右→左）
  [
    { x: 1550, y: 130 },   // 右上
    { x: 768, y: 350 },    // 中央
    { x: 230, y: 500 },    // 左下
  ],
  // パターン5: 縦ジグザグ（右起点）
  [
    { x: 1550, y: 130 },   // 右上
    { x: 230, y: 350 },    // 左中
    { x: 1200, y: 500 },   // 右下
  ],
];

const getPattern = (sceneIndex: number) => PATTERNS[sceneIndex % PATTERNS.length];
```

### パターン一覧

| # | パターン名 | 配置順序 |
|---|-----------|----------|
| 1 | 三角（右起点） | 右上→左中→右下 |
| 2 | Z字（右起点） | 右上→左上→右下 |
| 3 | 逆V字（右起点） | 右上→中央下→左上 |
| 4 | 対角線（右→左） | 右上→中央→左下 |
| 5 | 縦ジグザグ | 右上→左中→右下 |

### 使用例

```tsx
const Scene2Girl: React.FC = () => {
  const frame = useCurrentFrame();
  const fadeIn = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: "clamp" });
  const P = getPattern(8); // パターン9: 縦ジグザグ

  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      <StaticImage src="generated/manga-scene-02.png" />

      {/* 累積表示：パターンに沿って配置 */}
      <Sequence from={0}>
        <RectBubble text="1つ目のテキスト" x={P[0].x} y={P[0].y} scale={1.1} delay={5} />
      </Sequence>
      <Sequence from={50}>
        <RectBubble text="2つ目のテキスト" x={P[1].x} y={P[1].y} scale={1.2} delay={0} />
      </Sequence>
      <Sequence from={100}>
        <RectBubble text="3つ目のテキスト" x={P[2].x} y={P[2].y} scale={1.2} delay={0} />
      </Sequence>
    </AbsoluteFill>
  );
};
```

## 累積表示ルール

**重要**: 吹き出しは消えずに残る（累積表示）。`durationInFrames`は指定しない。

```tsx
{/* 累積表示：Sequenceにdurationを指定しない */}
<Sequence from={0}>
  <RectBubble text="テキスト1" x={P[0].x} y={P[0].y} scale={1.2} delay={5} />
</Sequence>
<Sequence from={50}>
  <RectBubble text="テキスト2" x={P[1].x} y={P[1].y} scale={1.2} delay={0} />
</Sequence>
<Sequence from={100}>
  <RectBubble text="テキスト3" x={P[2].x} y={P[2].y} scale={1.1} delay={0} />
</Sequence>
```

## 禁止事項

- **ShockBubbleV**: 黄色い震える吹き出しは使用しない（雰囲気を壊す）
- **近い配置**: 吹き出し同士が近すぎる配置はNG（10パターンを使用）
- **同じ画像でのトランジション**: 連続するシーンで同じ画像を使う場合、2つ目以降はfadeIn禁止（StaticSceneを使用）

## 同じ画像でのトランジション禁止ルール（重要）

連続するシーンで同じ画像を使う場合:

```tsx
// ❌ NG: 同じ画像なのにfadeIn（NewImageScene）を使用
<Sequence from={f1}><NewImageScene image="scene12.png">...</NewImageScene></Sequence>
<Sequence from={f2}><NewImageScene image="scene12.png">...</NewImageScene></Sequence>  // fadeIn発生！

// ✅ OK: 2つ目以降はStaticScene（fadeInなし）
<Sequence from={f1}><NewImageScene image="scene12.png">...</NewImageScene></Sequence>
<Sequence from={f2}><StaticScene image="scene12.png">...</StaticScene></Sequence>  // fadeInなし
```

## リスト表示での累積表示ルール（重要）

「1. ○○」「2. ○○」「3. ○○」のようなリスト表示では、前の吹き出しを消さない。

### 最重要: 吹き出しは1度出したら消さない＆アニメーション再発禁止

RectBubbleはspringアニメーションを持つため、delay=0でもアニメーションが再発生する。
**既存の吹き出しには`delay=-999`を指定してアニメーションを即完了状態にする。**

```tsx
// ❌ NG: delay=0でもアニメーション発生（springが再実行される）
<RectBubble text="タイトル" delay={showFrom === 0 ? 10 : 0} />

// ✅ OK: delay=-999で既存吹き出しのアニメーションを無効化
<RectBubble text="タイトル" delay={showFrom === 0 ? 10 : -999} />
```

### 完全な実装例

```tsx
const Scene5_Cumulative: React.FC<{ showFrom: number }> = ({ showFrom }) => {
  const frame = useCurrentFrame();
  // 画面fadeInは最初だけ
  const fadeIn = showFrom === 0 ? interpolate(frame, [0, 10], [0, 1]) : 1;

  return (
    <AbsoluteFill style={{ opacity: fadeIn }}>
      <Img src={staticFile("scene14.png")} />

      {/* タイトル: showFrom>0の時はアニメなし（delay=-999） */}
      <RectBubble text="今日からできること" x={230} y={130} delay={showFrom === 0 ? 10 : -999} />

      {/* 1: showFrom>1の時はアニメなし */}
      {showFrom >= 1 && (
        <RectBubble text="1. 業務を棚卸し" x={1550} y={130} delay={showFrom === 1 ? 10 : -999} />
      )}

      {/* 2: showFrom>2の時はアニメなし */}
      {showFrom >= 2 && (
        <RectBubble text="2. AIでできないか" x={230} y={550} delay={showFrom === 2 ? 10 : -999} />
      )}

      {/* 3: showFrom=3の時のみアニメあり */}
      {showFrom >= 3 && (
        <RectBubble text="3. 1つだけAI化" x={1550} y={550} delay={showFrom === 3 ? 10 : -999} />
      )}
    </AbsoluteFill>
  );
};
```

### 吹き出し位置の被り回避

**重要: 同じ側（左側同士/右側同士）に複数配置すると重なる！**

#### 4隅配置（4つの吹き出し向け）

- 左上: `x=230, y=130`
- 右上: `x=1550, y=130`
- 左下: `x=230, y=550`
- 右下: `x=1550, y=550`

#### 三角形配置（3つの吹き出し向け）

```tsx
// ❌ NG: 右上と右下が重なる
<RectBubble text="1つ目" x={1550} y={130} />  // 右上
<RectBubble text="2つ目" x={230} y={380} />   // 左中
<RectBubble text="3つ目" x={1550} y={600} />  // 右下 → 1つ目と重なる！

// ✅ OK: 三角形配置
<RectBubble text="1つ目" x={1550} y={130} />  // 右上
<RectBubble text="2つ目" x={230} y={380} />   // 左中
<RectBubble text="3つ目" x={900} y={550} />   // 中央下（三角形の底辺中央）
```

#### 配置パターン早見表

| 吹き出し数 | 推奨配置 |
|-----------|---------|
| 2つ | 対角（左上↔右下 or 右上↔左下） |
| 3つ | 三角形（右上→左中→中央下） |
| 4つ | 4隅（左上→右上→左下→右下） |

## スケール目安

| 文字数 | scale値 |
|--------|---------|
| 1〜5文字 | 1.3〜1.5 |
| 6〜10文字 | 1.1〜1.3 |
| 11〜15文字 | 0.9〜1.1 |
| 16文字以上 | **分割必須** |

## 文字切れ防止ルール（重要）

**12文字以上は分割を検討、15文字超えは必ず分割**

縦書き吹き出しは画面端で切れやすいため、長いテキストは複数の吹き出しに分割する。

```tsx
// ❌ NG: 長すぎて切れる
<RectBubble text="それがもうイノベーションになる" scale={0.95} />  // 15文字 → 切れる

// ✅ OK: 分割して表示
<Sequence from={50}>
  <RectBubble text="それがもう" x={P[1].x} y={P[1].y} scale={1.2} />
</Sequence>
<Sequence from={80}>
  <RectBubble text="イノベーションになる" x={480} y={650} scale={1.0} />
</Sequence>
```

### 画面端の危険位置

右端（x=1550）に配置する場合は特に注意。長いテキストは中央寄り（x=1200〜1400）に配置するか分割。

### 追加位置の例（4つ目以降の吹き出し用）

パターンは3位置だが、4つ目以降が必要な場合：
- 中央下: `{ x: 768, y: 650 }`
- 左下: `{ x: 480, y: 650 }`
- 右中: `{ x: 1200, y: 400 }`

## 効果音（SE）

シーン切り替え時にSEを追加：

```tsx
<Sequence from={sceneStart} durationInFrames={sceneDuration}>
  <SceneComponent />
  <Audio src={staticFile("audio/narration.mp3")} volume={1} />
  <Audio src={staticFile("sfx/whoosh.mp3")} volume={0.3} />
</Sequence>
```

## フォント

源暎アンチック v5（GenEi Antique v5）を使用。
漫画吹き出しの定番フォント。

## 字幕ルール

**全セリフ全文表示が必須**

吹き出しのテキストは、ナレーションの全文をそのまま表示する。省略・要約は禁止。

```tsx
// ❌ NG: 省略
<RectBubble text="電卓を使ってる社員" ... />

// ✅ OK: 全文表示
<RectBubble text="Excelを使うべき場面で" ... />
<OvalBubble text="電卓を使ってる社員" ... />
<RectBubble text="どう思う？" ... />
```

長いセリフは複数の吹き出しに分割し、パターン配置に沿って順次表示。

## 音声同期ルール（重要）

**1音声ファイル＝1吹き出し の原則**

### 禁止パターン

```tsx
// ❌ NG: 1つの音声ファイルに複数の吹き出しタイミング
<Audio src={staticFile("audio/scene-all.mp3")} />
<Sequence from={0}><RectBubble text="セリフ1" /></Sequence>
<Sequence from={90}><RectBubble text="セリフ2" /></Sequence>  // ズレる！
<Sequence from={180}><RectBubble text="セリフ3" /></Sequence> // ズレる！
```

### 正しいパターン

```tsx
// ✅ OK: 吹き出しごとに分割音声
const AUDIO = {
  s1_01: 51,  // ffprobeで計測したフレーム数
  s1_02: 45,
  s1_03: 50,
};

const t1 = 0;
const t2 = AUDIO.s1_01;
const t3 = t2 + AUDIO.s1_02;

// 音声と吹き出しを同じSequenceのfromで同期
<Sequence from={t1}>
  <Audio src={staticFile("audio/s1-01.mp3")} volume={1} />
</Sequence>
<Sequence from={t1}>
  <RectBubble text="セリフ1" x={P[0].x} y={P[0].y} scale={1.1} delay={5} />
</Sequence>

<Sequence from={t2}>
  <Audio src={staticFile("audio/s1-02.mp3")} volume={1} />
</Sequence>
<Sequence from={t2}>
  <RectBubble text="セリフ2" x={P[1].x} y={P[1].y} scale={1.2} delay={0} />
</Sequence>
```

### TTS分割生成スクリプト

```typescript
// scripts/generate-manga-split-tts.ts
const lines: Line[] = [
  { id: "s1-01", text: "ある あきの あめのひ" },
  { id: "s2-01", text: "はいぎょー すんぜんの おれの りょーてーの まえに" },
  // セリフごとに1ファイル
];
```

### フレーム数計測

```bash
# ffprobeで音声長を取得してフレーム換算
for f in public/audio/s*.mp3; do
  dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$f")
  frames=$(echo "$dur * 30" | bc)
  echo "$(basename $f): ${frames%.*} frames"
done
```

### TTS発音

Fish Audioは漢字を正しく読むため、漢字混じりテキストをそのまま渡す。
発音がおかしい場合はカタカナに変更する。
