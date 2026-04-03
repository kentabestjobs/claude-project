---
paths:
  - "scripts/generate-image*.ts"
  - "public/generated/**"
---

# 画像生成ガイドライン

## API設定

- **プロバイダー**: fal.ai
- **モデル**: `fal-ai/gemini-3-pro-image-preview`
- **解像度**: 2K
- **アスペクト比**: 9:16（縦動画がデフォルト）/ 横動画の場合のみ 16:9 に変更

## 🔴 スタイルカタログから毎回選択（必須）

**画像スタイルは動画ごとに異なるものを使用。制作開始前に必ずユーザーに確認。**
**⚠️ ユーザーが事前指定済み（「全部実写で」「#27で」等）の場合はカタログ確認スキップ可。**

```bash
npm run style-samples  # 30種サンプル生成（5並行・初回のみ）
# → .claude/resources/style-catalog.html で確認・選択
# → ユーザーが番号で指定（例: 「1番目のスクリプトは#6（カワイイ）で」）
```

**「カタログ」「スタイル選択」「テイスト」等のキーワードが出たら → style-catalog.html を提示**

### 🔴🔴🔴 スタイル適用ルール（最重要 — カタログをそのまま使うな！）

**カタログ = 絵のタッチ・技法の参考。カタログのプロンプトをそのままSTYLEにコピペするのは絶対禁止。**

カタログのプロンプトには「描画技法」と「被写体/シーン」が混在している。
STYLEに入れるのは**画風・塗り・色味 + スタイルの個性を作る視覚効果**。

#### 分離の原則（3定数体制）

generate-image.ts には以下の3定数を定義する:

| 定数 | 役割 | 例 |
|------|------|-----|
| **STYLE** | 画風・塗り・色味・視覚効果 | `"bright anime illustration, sparkle and glitter effects, vivid saturated colors, clean cel shading, high-key dramatic lighting"` |
| **CHAR** | 🔴 主人公キャラの外見定義（全シーン共通） | `"a young Japanese woman with long pastel-pink hair in twin tails, bright emerald green eyes, wearing a white cropped hoodie with neon-blue circuit-pattern accents and a short black pleated skirt, same character in every scene"` |
| シーンプロンプト | そのシーンの状況・アクション・背景 | `"waving at viewer in cozy bedroom"` |

#### 🔴🔴🔴 CHAR定数（キャラクター統一 — 必須・例外なし）

**全シーンに同じキャラクターを登場させるため、CHAR定数で外見を具体的に固定する。**

```typescript
// 🔴 CHARに含めるもの（具体的に → 一貫性が生まれる）
const CHAR = "a young Japanese woman with long pastel-pink hair in twin tails, " +
  "bright emerald green eyes, " +
  "wearing a white cropped hoodie with neon-blue circuit-pattern accents " +
  "and a short black pleated skirt, " +
  "same character in every scene";

// 各シーンで使う
{ prompt: `${NO_TEXT}, ${STYLE}, ${CHAR}, waving at viewer in cozy bedroom` }
{ prompt: `${NO_TEXT}, ${STYLE}, ${CHAR}, alarmed in factory as machine sparks` }
```

**CHARに含める要素**:
- 髪: 色 + 長さ + スタイル（例: long pastel-pink hair in twin tails）
- 目: 色（例: bright emerald green eyes）
- 服装: 具体的なアイテム + 色 + 特徴（例: white cropped hoodie with neon-blue circuit accents）
- 末尾に `same character in every scene` を追加（一貫性の強調）

**CHARに含めないもの**:
- 表情（シーンごとに変わる）
- ポーズ（シーンごとに変わる）
- 年齢の数字（AIが不安定になる）

### 🔴🔴🔴 スタイル番号に応じたCHARの書き分け（実写 vs イラスト）

**選択したスタイル番号によって、CHARの記述スタイルを変える。ミスマッチは禁止。**

| スタイル番号 | カテゴリ | CHARの書き方 |
|------------|---------|-------------|
| **#1〜#23** | イラスト系 | アニメ・イラスト的な外見描写（鮮やかな髪色・大きな目・デフォルメOK） |
| **#24〜#30** | 実写系 | リアルな人物描写（自然な髪色・現実的な服装・写実的な特徴） |

#### イラスト系（#1〜#23）のCHAR例

```typescript
// アニメ・ファンタジー的な描写OK
const CHAR = "a young Japanese woman with long pastel-pink hair in twin tails, " +
  "bright emerald green eyes, " +
  "wearing a white cropped hoodie with neon-blue circuit-pattern accents " +
  "and a short black pleated skirt, same character in every scene";
```

**特徴**: 非現実的な髪色（ピンク・青・銀）、大きな瞳、アニメ的な服装デザインが可能

#### 実写系（#24〜#30）のCHAR例

```typescript
// 🔴 デフォルト: 若い日本人女性（ユーザー指定 2026年2月18日）
const CHAR = "a young Japanese woman in her early 20s with long black hair, " +
  "wearing a stylish casual outfit, same person in every scene";

// 男性の場合
const CHAR = "a Japanese man in his 30s with short neat black hair, " +
  "wearing a dark navy blazer over a white t-shirt, " +
  "same person in every scene";
```

**🔴 デフォルトキャラクター**: ユーザーが指定しない場合は**若い日本人女性（20代前半）**を使用
**特徴**: 自然な髪色（黒・茶・ダークブラウン）、現実的な服装、`same person`で統一

#### ❌ ミスマッチ禁止例

```
❌ 実写スタイル（#27）+ アニメCHAR
STYLE = "dramatic high-contrast photography..."
CHAR = "pastel-pink twin tails, emerald green eyes"  // ← 実写なのにアニメ髪色

❌ イラストスタイル（#4）+ 実写CHAR
STYLE = "modern Japanese anime style..."
CHAR = "short neat black hair, clean-shaven face"  // ← アニメなのに地味すぎ
```

#### スタイル選択時のCHAR確認フロー

1. ユーザーがスタイル番号を選択
2. **#1〜#23 → 「アニメ風キャラにしますか？ どんな見た目がいいですか？」**
3. **#24〜#30 → 「実写風キャラにします。性別・年齢・服装のイメージはありますか？」**
4. ユーザーの回答に基づいてCHAR定数を作成

**❌ CHARなしは絶対禁止 — 技術テーマ・抽象テーマでも例外なし**

### 🔴🔴🔴 技術・抽象テーマでもキャラクター必須（2026年2月15日追加）

**セキュリティ、AI、テクノロジー等の抽象的なテーマでも必ずCHAR定数を定義してキャラクターを登場させる。**

```
❌ 禁止: 「技術テーマだからキャラ不要」「アイコンとシンボルで表現」
→ 人物なしの画像は視聴者の共感を得られず、動画が単調になる

✅ 必須: どんなテーマでもキャラクターを登場させ、概念と「対話」させる
→ キャラが驚く、操作する、困る、解説する等のアクションで内容を表現
```

**抽象テーマでのキャラクター活用パターン**:

| シーン内容 | ❌ キャラなし | ✅ キャラあり |
|-----------|------------|------------|
| セキュリティ警告 | 警告アイコンだけ | キャラがPCの前で驚いた表情、画面に警告表示 |
| マルウェア感染 | ネットワーク図だけ | キャラが赤く光るサーバールームで焦っている |
| 対策チェックリスト | チェックリストだけ | キャラがホワイトボードの前で指差し説明 |
| 技術解説 | 図解だけ | キャラがモニターに囲まれて分析中 |

**シーンプロンプトの書き方（キャラ+概念）**:
```typescript
// ❌ NG: キャラなし（アイコンだけ）
{ prompt: `..., warning icon with red alert, cracked security shield` }

// ✅ OK: キャラが概念と対話
{ prompt: `..., ${CHAR}, shocked expression staring at laptop screen showing red warnings, dark room lit by monitor glow` }
{ prompt: `..., ${CHAR}, pointing at whiteboard diagram explaining security layers, confident teaching pose` }
{ prompt: `..., ${CHAR}, crouching in massive server room, overwhelmed by rows of blinking red lights` }
```

#### STYLE定数に入れるもの / 入れないもの

| 要素 | STYLE | CHAR | シーンプロンプト | 除外 |
|------|:---:|:---:|:---:|:---:|
| 画風（anime, pixel art等） | ✅ | | | |
| 塗り（cel shading, lineart等） | ✅ | | | |
| 色味（vivid, pastel等） | ✅ | | | |
| スタイルの個性を作る視覚効果（sparkle, glow等） | ✅ | | | |
| 照明の質（high-key, dramatic lighting等） | ✅ | | | |
| キャラ外見（髪色、服装等） | | ✅ | | |
| シーン内容（factory, city等） | | | ✅ | |
| 表情・ポーズ | | | ✅ | |
| 画角（front view等） | | | | ✅（ANTI_ROTATION） |
| 向き指定（portrait, vertical等） | | | | ✅（ANTI_ROTATION） |
| 固有名詞（Love Live等） | | | | ✅ |
| 品質（professional等） | | | | ✅（効果薄） |

#### 変換例

```
❌ カタログそのまま（禁止）:
STYLE = "Japanese idol anime illustration, Akihabara idol culture, cute Japanese
girl in sparkling idol costume, bright colorful stage lighting, sparkles and star
particle effects, Love Live and Idolmaster inspired aesthetic, energetic dynamic
pose, concert poster quality art"
→ 全シーンがアイドルコンサート風になる（被写体・ポーズ・固有名詞が混入）

❌ 削りすぎ（NG）:
STYLE = "colorful anime illustration, clean lineart, vivid colors"
→ 汎用的すぎて一貫性ゼロ。スタイル#14の個性（sparkle感）が消える

✅ 画風 + スタイルの個性を作る視覚効果（正しい）:
STYLE = "bright anime illustration, sparkle and glitter effects, vivid saturated colors, clean cel shading, high-key dramatic lighting"
→ #14の「華やか・キラキラ」な個性を維持しつつ、内容は自由
```

#### STYLEプロンプト作成手順

1. カタログからユーザーが選んだスタイルのプロンプトを取得
2. **画風・塗り・色味を抽出**
3. **そのスタイルを他と区別する視覚効果を残す**（sparkle, glow, soft lighting等）
4. **以下は全て除去**: 被写体、キャラ描写、構図、ポーズ、画角、向き指定、固有名詞、品質
5. **CHAR定数で主人公の外見を具体的に定義**（髪・目・服装）
6. 画角・縦向き制御はANTI_ROTATIONが自動で付与するのでSTYLEには不要

### 30種スタイル一覧（v4: 日本カルチャー + 実写版・全て日本人前提）

| # | カテゴリ | ID | 日本語名 |
|---|---------|-----|---------|
| 1 | お気に入り | warm-pixel-art | ピクセルアート（暖色） |
| 2 | お気に入り | cool-pixel-art | ピクセルアート（寒色） |
| 3 | お気に入り | dark-pixel-art | ピクセルアート（ダーク） |
| 4 | お気に入り | anime | アニメ風 |
| 5 | お気に入り | isometric | アイソメトリック |
| 6 | お気に入り | kawaii | カワイイ |
| 7 | お気に入り | childrens-book | 絵本風 |
| 8 | お気に入り | anime-movie | 劇場版アニメ |
| 9 | お気に入り | game-cg | ゲームCG |
| 10 | お気に入り | ukiyoe | 浮世絵 |
| 11 | お気に入り | ink-wash | 水墨画 |
| 12 | お気に入り | 3d-lowpoly | ローポリ3D |
| 13 | アキバ系 | akiba-moe | アキバ系萌え |
| 14 | アキバ系 | akiba-idol | アキバ系アイドル |
| 15 | アキバ系 | akiba-cosplay | アキバ系コスプレ |
| 16 | アキバ系 | akiba-chibi | アキバ系ちびキャラ |
| 17 | ギャル系 | gyaru-pop | ギャルポップ |
| 18 | ギャル系 | gyaru-street | ギャルストリート |
| 19 | 日本アニメ | japan-anime-classic | 日本アニメ（クラシック） |
| 20 | 深夜アニメ | shinya-fantasy | 深夜アニメ（ファンタジー） |
| 21 | 深夜アニメ | shinya-slice | 深夜アニメ（日常系） |
| 22 | ポップカルチャー | harajuku-pop | 原宿ポップ |
| 23 | ポップカルチャー | shibuya-culture | 渋谷カルチャー |
| 24 | 実写 | photo-cinematic | 実写シネマティック |
| 25 | 実写 | photo-portrait | 実写ポートレート |
| 26 | 実写 | photo-street | 実写ストリートスナップ |
| 27 | 実写 | photo-dramatic | 実写ドラマチック |
| 28 | 実写 | photo-soft | 実写ソフトフォーカス |
| 29 | 実写 | photo-neon | 実写ネオン夜景 |
| 30 | 実写 | photo-documentary | 実写ドキュメンタリー |

**スタイルプロンプトの定義**: `.claude/resources/style-catalog.md`
**リファレンス画像**: `.claude/resources/style-samples/style-XX.jpg`

### 🔴 スタイルサンプル画像の整合性チェック

**サンプル画像の内容がスタイル名と一致していることを保証する。**

```
事故例（2026年2月25日）:
  style-29.jpg（実写ネオン夜景）が昼間のポートレート写真だった
  → カタログHTMLで選択しても期待と異なるスタイルになる
  → 正しいネオン夜景画像で再生成して差し替え
```

**サンプル画像を再生成する場合**:

```bash
# 🔴 再生成スクリプト（推奨 — 手動生成は禁止）
npm run regen-style -- 29
# → バックアップ → fal.ai生成 → JPEGサムネイル化 → 目視確認プロンプト
```

**手順（スクリプトが自動実行）**:
1. 既存画像をバックアップ（タイムスタンプ付き）
2. style-catalog.md のプロンプト + BASE_SCENE で fal.ai 生成
3. `sips -s format jpeg -Z 400` でサムネイル化
4. `.claude/resources/style-samples/style-XX.jpg` を差し替え
5. **🔴 必ず目視確認**: 画像がスタイル名と一致するか確認
6. 一致しない場合は再度 `npm run regen-style -- XX` を実行

**🔴🔴🔴 再発防止（事故3回: 2026-02-25, 2026-02-26）**:
- 手動でfal.aiを叩いてサンプル画像を作るのは禁止 → 必ず `npm run regen-style` を使う
- 生成後の目視確認をスキップしない
- 特に実写系（#24〜#30）はプロンプトだけではスタイルの雰囲気が出にくい場合がある → 2回生成して良い方を選ぶ

## 🔴🔴🔴 PREFIX衝突防止（画像生成前の必須チェック）

**generate-image.tsは`fs.existsSync`で既存ファイルをスキップする。同じPREFIXの古い画像が残っていると、新しいスタイルで再生成されずに古い画像がそのまま使われる。**

### 事故パターン（2026年2月15日発生）

```
1回目: PREFIX="oc", スタイル=#3（ピクセルダーク）, シーン: oc-01a ~ oc-14
2回目: PREFIX="oc", スタイル=#30（実写ドキュメンタリー）, シーン: oc-01a ~ oc-06c
→ oc-01a ~ oc-04e は1回目の画像がスキップされ、ピクセルアート風のまま残った
→ oc-04f ~ oc-06c のみ新スタイルで生成された
→ 動画の途中でスタイルが激変するむちゃくちゃな動画が完成
```

### 必須チェック手順（`npm run image`実行前）

```bash
# 1. 同じPREFIXの既存画像があるか確認
ls public/generated/[PREFIX]-*.png 2>/dev/null | wc -l

# 2. 1枚以上ある場合 → 全削除してから生成
rm -f public/generated/[PREFIX]-*.png
rm -f out/images/[PREFIX]-*.png

# 3. npm run image（全シーン新規生成）
npm run image

# 4. 生成後にout/imagesへコピー
cp public/generated/[PREFIX]-*.png out/images/
```

### エージェント向けルール

**generate-image.ts作成時に以下を必ず実行:**

1. PREFIXを決めたら `ls public/generated/[PREFIX]-*.png` で既存画像を確認
2. **1枚でもある場合は全削除** → `rm -f public/generated/[PREFIX]-*.png && rm -f out/images/[PREFIX]-*.png`
3. 削除後に `npm run image` を実行
4. **スキップログ（`⏭️ スキップ`）が1件でも出たらエラー扱い** → 原因調査

**❌ 禁止**: 既存画像がある状態で`npm run image`を実行する（スキップされて古い画像が混在する原因）

## 画像重複チェック（必須）

画像生成後、必ずMD5ハッシュで重複チェック:

```bash
md5 public/generated/*.png | awk '{print $4, $2}' | sort
```

同じハッシュがある場合は再生成が必要。

## APIエラー対応

| エラー | 原因 | 対応 |
|--------|------|------|
| Forbidden / Exhausted balance | 残高切れ | https://fal.ai/dashboard/billing でチャージ |
| Rate limit | 連続リクエスト | 数秒待って再試行 |
| Invalid API key | キー無効 | キーを再発行 |

## 1シーン = 1画像

画像の使い回しは禁止。各シーンに固有の画像を生成すること。

## 🔴🔴🔴 シーン数の上限（2026年2月15日追加）

**動画の尺に対してシーン数が多すぎると、画像生成コスト・時間が爆発する。**

| 動画尺 | 推奨シーン数 | 上限 |
|--------|------------|------|
| 30秒以下 | 5-8 | 10 |
| 60秒 | 8-15 | 18 |
| 90秒 | 12-20 | 25 |
| 180秒 | 20-35 | 40 |

**計算目安**: 1シーンあたり3-5秒（30fps = 90-150フレーム）

**❌ 禁止**: 60秒動画で20シーン以上生成する
**❌ 禁止**: 台本のナレーション1文を複数シーンに分割する（1文=1シーンが原則）
**✅ 正しい**: 台本のナレーションを句点（。）で区切り、各文を1シーンにする

**異常検知**: `npm run tts` 後にシーン数が上限を超えていたら、文の結合で減らす。

## 🔴🔴🔴 構図バリエーション要求（2026年2月18日更新）

**全シーンが同じような構図（画角・距離・アングル）だと、動画が単調になる。**

### ショットタイプを混ぜる（必須）

各動画で以下の3種類以上を使うこと:

| ショットタイプ | 英語プロンプト例 | 使い所 |
|-------------|----------------|--------|
| クローズアップ | `extreme close-up of face`, `close-up detail shot` | 感情表現・重要な瞬間 |
| ミディアムショット | `medium shot waist-up`, `half-body shot` | 会話・説明シーン |
| ワイドショット | `wide establishing shot`, `full scene overview` | 場所紹介・状況説明 |
| 俯瞰・鳥瞰 | `top-down overhead view`, `bird's eye perspective` | 全体像・構造説明 |
| ローアングル | `low angle looking up`, `dramatic upward perspective` | 威圧感・迫力 |
| オーバーショルダー | `over-the-shoulder view`, `looking at screen from behind` | PC操作・会話 |

### 🔴🔴🔴 シーン記述の多様性（2026年2月18日追加 — 最重要）

**ショットタイプだけでなく、場所・アクション・環境も変えないと画角が似すぎる。**
**特に実写スタイル（#24〜#30）はキャラ+背景のバリエーションが命。**

#### 事故パターン（CNT-00899で発生・実例）

```
❌ 全25シーンが「ネオン街に立つ男性 + ジェスチャー/表情違い」だけ
→ 画角・背景・雰囲気が全て同じ → 紙芝居にならず同じ写真の連続に見える
→ ユーザーFB: 「画角が似すぎている。全部同じシーン」

原因1: シーンプロンプトが「gesture/expression」の違いだけで、
       場所・状況・カメラ距離・環境インタラクションが全て同じ
原因2: STYLE定数に「Kabukicho atmosphere」「rain-wet streets」等の
       シーン要素が混入 → 全シーンが同じ場所・天気になった
原因3: CHAR定数に「eyes reflecting neon lights」等のシーン依存描写が
       含まれていた → 全シーンが似た雰囲気に
```

#### 3軸バリエーション（必須）

シーンプロンプトは以下の**3軸全て**をシーンごとに変えること:

| 軸 | 説明 | ❌ NG | ✅ OK |
|----|------|------|------|
| **場所** | 背景・ロケーション | 全シーン「ネオン街」 | カフェ、オフィス、駅、屋上、自室、交差点... |
| **アクション** | キャラが何をしているか | 全シーン「立って話す」 | PCで作業、スマホを見せる、歩く、座る、振り返る... |
| **カメラ距離** | ショットタイプ | 全シーン「ミディアム正面」 | クローズアップ、ワイド、俯瞰、ローアングル... |

#### シーンプロンプト多様性チェックリスト（画像生成前に確認）

- [ ] 同じ場所（背景）が3回以上連続していないか
- [ ] 同じアクション（立つ、座る等）が3回以上連続していないか
- [ ] 同じカメラ距離が3回以上連続していないか
- [ ] 全体で場所が最低3種類以上あるか
- [ ] キャラが環境と関わっているか（ただ立っているだけはNG）

#### 実写スタイルのシーンプロンプト例（#24〜#30）

```typescript
// ❌ NG: 全部「ネオン街 + ジェスチャー違い」（画角が似すぎる）
{ prompt: `..., ${CHAR}, shocked expression in neon street` },
{ prompt: `..., ${CHAR}, explaining gesture in neon street` },
{ prompt: `..., ${CHAR}, pointing in neon street` },
{ prompt: `..., ${CHAR}, serious expression in neon street` },

// ✅ OK: 場所・アクション・カメラ距離を全部変える
{ prompt: `..., ${CHAR}, sitting at dimly-lit cafe table, laptop open, leaning forward with interest, warm ambient lighting` },
{ prompt: `..., ${CHAR}, extreme close-up of eyes reflecting multiple monitor screens in dark room` },
{ prompt: `..., ${CHAR}, walking through busy Shibuya crossing, wide shot, umbrella in hand, neon billboards above` },
{ prompt: `..., ${CHAR}, standing on rooftop overlooking city skyline, wind blowing hair, dramatic low angle` },
{ prompt: `..., ${CHAR}, over-the-shoulder view typing on mechanical keyboard, dual monitors showing code, cozy home office` },
{ prompt: `..., ${CHAR}, bird's eye view sitting cross-legged on floor surrounded by scattered papers and devices` },
{ prompt: `..., ${CHAR}, silhouette against floor-to-ceiling window, city lights behind, contemplative pose` },
{ prompt: `..., ${CHAR}, laughing at phone screen in convenience store, fluorescent lighting, casual candid moment` },
```

### 🔴🔴🔴 バリエーションチェックリスト（BLOCKING — npm run image 実行前に全項目パス必須）

**このチェックリストを全項目パスしない限り `npm run image` の実行は禁止。**

- [ ] 同じショットタイプが3回以上連続していないか
- [ ] 3種類以上のショットタイプが含まれているか
- [ ] 背景（場所）が最低3種類以上あるか（3種類未満は絶対NG）
- [ ] キャラのポーズ・アクションがシーンごとに異なるか
- [ ] キャラが環境と関わっているか（ただ立っているだけが5割以上はNG）
- [ ] 「ジェスチャー/表情の違いだけ」のシーンが3つ以上連続していないか
- [ ] STYLE定数にシーン要素（場所・天気・建物名）が混入していないか
- [ ] CHAR定数にシーン依存描写（特定の光の反射等）が含まれていないか

### 🔴 STYLE汚染の防止（2026年2月18日追加）

**STYLE定数にシーン要素を入れると、全シーンが同じ場所・雰囲気になる。**

```typescript
// ❌ NG: STYLE にシーン要素が混入
const STYLE = "neon-lit night photography, Kabukicho and Shinjuku atmosphere, " +
  "rain-wet streets reflecting lights, Japanese nightlife culture...";
// → 全シーンが歌舞伎町の雨の夜になる

// ✅ OK: STYLE は視覚技法のみ
const STYLE = "neon-lit night photography, cyberpunk aesthetic, " +
  "high ISO grain, dramatic neon lighting, photorealistic quality, " +
  "vibrant colorful light reflections, cinematic depth of field";
// → ネオンの雰囲気は保ちつつ、場所はシーンごとに自由
```

**STYLE に入れてはいけないもの（シーン要素）**:
- 具体的な地名（Kabukicho, Shinjuku, Shibuya等）
- 天気（rain-wet, snowy等）→ シーンプロンプトへ
- 建物・場所（streets, cafe, office等）→ シーンプロンプトへ
- 文化的コンテキスト（nightlife culture等）→ シーンプロンプトへ

### 🔴 CHAR緩和のルール（2026年2月18日追加）

**ユーザーが「画角が同じ」「似すぎ」とフィードバックした場合、CHARの緩和を検討する。**

```typescript
// ❌ 詳細すぎるCHAR → 全シーンが似た雰囲気に
const CHAR = "a young Japanese tech professional in his late 20s with black hair, " +
  "wearing a dark hoodie with subtle tech brand logo, " +
  "sharp intelligent eyes reflecting neon lights, " +  // ← シーン依存
  "same character in every scene";

// ✅ 緩和版CHAR → コア特徴のみ残し、シーン自由度を確保
const CHAR = "a young Japanese man with short black hair, " +
  "wearing a dark hoodie, same person in every scene";
```

**CHAR緩和の基準**:
- **残すもの**: 性別、おおよその年齢層、髪の色・長さ、服装の基本形
- **削るもの**: 光の反射描写、詳細な表情、具体的なブランド、職業的描写
- **末尾**: `same person/character in every scene` は必ず残す

## 🔴 画像歯抜け（欠損）チェック — レンダリング前必須

画像生成後、SCENE_ORDERの全IDに対応する画像が存在するか必ず確認:

```bash
# 期待枚数とファイル数を照合
ls out/images/[prefix]-*.png | wc -l
ls public/generated/[prefix]-*.png | wc -l
```

**両方のディレクトリで枚数がSCENE_ORDERのシーン数（ending除く）と一致すること。**
欠損があるままレンダリングすると黒フレームになる。

## ショート動画（縦動画）の画像生成

- **aspect_ratio: "9:16"** を使用（16:9で生成して回転はNG）
- プロンプトに `portrait orientation vertical composition` を追記
- 生成後、画像の向き（キャラクターが正立しているか）を目視確認
- 回転している場合は再生成（回転補正は不可 - 画像が切れる）

### 🔴 コンテンツ回転問題（解像度は正しいが中身が横向き）

**Gemini 3 Proは9:16の解像度で出力しても、描画内容を90度回転させることがある。**
`sips` や `file` コマンドの解像度チェックでは検出不可能。

**防止策**: プロンプトv3（2026年2月12日更新）

v2でも回転率10-15%だったため、プロンプト構造を変更。
**アンチ回転プロンプトをシーンプロンプトの最先頭に配置する。**

```
STRICT VERTICAL COMPOSITION RULES (9:16 phone screen):
1. Character heads at IMAGE TOP, feet at IMAGE BOTTOM
2. Ground/floor = BOTTOM edge, sky/ceiling = TOP edge
3. All objects obey gravity: furniture legs DOWN, tabletops HORIZONTAL
4. Camera: straight-on FRONT VIEW, eye-level, NO tilting
5. DO NOT rotate scene 90 degrees. This is a PHONE SCREEN viewed VERTICALLY.
6. Imagine you are HOLDING YOUR PHONE UPRIGHT - the image must look correct in that orientation.
7. If drawing indoors: floor at bottom, ceiling at top, walls on left and right.
8. NEVER compose a landscape scene and rotate it - compose natively for portrait.
```

**⚠️ 旧ルール廃止**: 以前はSTYLEに `portrait orientation vertical composition, front view eye-level camera angle...` を入れていたが、
全シーン同ポーズになるため現在はSTYLEに入れない。ANTI_ROTATIONだけで十分。

**プロンプト構造順序（最重要）**:
```
[ANTI_ROTATION], [NO_TEXT], [STYLE], [シーン固有のプロンプト]
```
→ アンチ回転を**最初**に配置してモデルへの影響を最大化する。

### 🔴🔴🔴 回転リスクの高いプロンプトパターン（2026年2月23日追加）

**ANTI_ROTATIONプロンプトv3を使用しても、以下のパターンはモデルが回転して描画する確率が高い（15-25%）。**

#### 回転事故履歴

| 日付 | 動画 | 画像 | 原因プロンプトパターン | 対処 |
|------|------|------|---------------------|------|
| 2026-02-20 | CNT-00899 | oc899-02c | `shot from below looking up, dramatic perspective` | `straight-on eye level looking frontally` に変更 |
| 2026-02-23 | CNT-00893 | gw893-01b | デスクで操作するシーン（俯瞰的構図の誘発） | `medium waist-up shot from straight-on front view at eye level` を明示 |
| 2026-02-23 | CNT-00893 | gw893-03a | ネットワーク可視化シーン（空間的な広がりの表現が横構図を誘発） | `standing upright` + `floor tiles visible at bottom` で重力アンカー追加 |

#### 🔴 回転を誘発する危険プロンプト（使用禁止 or 対策必須）

| 危険パターン | 回転リスク | 安全な代替表現 |
|------------|-----------|--------------|
| `shot from below looking up` | 極高 | `straight-on eye level front view` |
| `dramatic upward perspective` | 極高 | `medium shot at eye level` |
| `bird's eye view` / `top-down view` | 高 | `slightly elevated angle` + `floor visible at bottom` |
| `overhead view` | 高 | `medium shot showing desk from front` |
| `wide establishing shot`（室内） | 中 | `medium wide shot with walls on left and right` |
| `panoramic view` | 中 | `wide shot with ground at bottom, sky at top` |
| `tilted camera` / `dutch angle` | 高 | 使用禁止 |
| `looking down at`（手元を見下ろす） | 中 | `waist-up shot, character looking at [object] in hands` |
| `aerial view` | 極高 | 使用禁止（縦動画） |
| `cinematic widescreen composition`（STYLEに混入） | 中 | STYLEから除去（横構図を誘発する） |

#### 🔴 回転防止の安全パターン（推奨）

**シーンプロンプトの末尾に以下のいずれかを追加すると回転率が大幅に下がる:**

```
# 重力アンカー: 床・地面を画像下端に配置させる
"floor tiles visible at bottom of image"
"ground visible at image bottom edge"
"feet on the ground, floor at bottom"

# カメラ方向の明示: 正面からの撮影を強制
"straight-on front view at eye level"
"medium waist-up shot from front"
"camera at eye level facing character directly"

# 姿勢の明示: キャラクターの重力方向を固定
"standing upright"
"sitting upright in chair"
"character oriented vertically, head at top"
```

**特に効果の高い組み合わせ（回転率を5%以下に低減）**:
```typescript
// 🔴 安全コンボ: 姿勢 + カメラ方向 + 重力アンカー
`${CHAR}, standing upright in server room, ..., medium shot from straight-on front view at eye level, floor visible at bottom`

// 🔴 デスクシーンの安全パターン
`${CHAR}, sitting upright at desk, ..., medium waist-up shot from front, desk surface horizontal at waist height`
```

#### 🔴 NG画像の再生成手順

1. NG画像を `public/generated/` と `out/images/` の両方から削除
2. **回転リスクの高いパターンを特定**し、上記の安全パターンに置き換え
3. 個別再生成スクリプトを作成（`scripts/regen-[prefix].ts`）
4. 実行 → `public/generated/` に生成 → `out/images/` にコピー
5. `npm run check:orientation [prefix]` で再チェック
6. 再生成スクリプトは確認後に削除

### 🔴🔴🔴 画像方向チェック — 2段階必須（2026年2月12日更新）

**ショート動画は2段階で画像方向をチェック。どちらもスキップ厳禁。**

#### 🔴 黒背景画像の許容（2026年2月20日追加）

**check-orientationで黒背景（暗い背景）の画像はOKとして許容する。**
黒背景は意図的な演出（夜景、サーバールーム、暗い室内等）の場合が多く、
回転問題とは無関係。NG判定は「キャラクターが横向き」「重力方向がおかしい」場合のみ。

```
✅ OK: 黒背景・暗い背景（意図的な演出）
✅ OK: キャラクターが正立している暗いシーン
❌ NG: キャラクターが90度回転（背景の明暗に関係なく）
```

#### 第1段階: check:orientation（STEP 1直後）

```bash
npm run check:orientation [prefix]
```

- 出力: `out/check-orientation-[prefix].html`
- **🔴 HTMLは `../public/generated/` を直接参照**（`out/images/`へのコピー不要）
- ユーザーが全画像をOK/NG判定するまで次のステップに進まない
- NG画像 → 削除 → `npm run image` → 再チェック（全OKまでループ）
- **黒背景・暗い背景の画像はOK扱い**（回転していない限り）

**このステップをスキップしてプレビューに進むのは絶対禁止。**

#### 第2段階: subtitle-review HTML（STEP 2）

subtitle-reviewにも「画像回転NG」ボタン（紫）を追加。
字幕レビュー中に画像方向の問題が見つかった場合:
- **STEP 1（画像生成）に戻る**（字幕修正ではない）
- 該当画像を再生成 → check:orientation再実行 → 全OK確認

**画像再生成後はレンダリング済みMP4がある場合、再レンダリング必須。**

## validate-audio-frames.ts のショート版制限事項

**ショート版（*Short.tsx）は横版の音声（gc-*, cs-*, kp-*等）を再利用する。**
validate-audio-frames.ts のprefix自動検出は「コンポーネント名 → kebab-case → 先頭単語」で検出するため、
ショート版では正しいprefixが見つからない（例: GensparkCallShort → "genspark-" だが実際は "gc-"）。

**回避策**: ショート版のバリデーションは横版コンポーネントで実行するか、手動でフレーム数を確認する。
