# simple-manga-video スキル

シンプルなマンガ動画制作（画像+TTS+字幕）

## トリガー

「マンガで」「漫画動画」「動画作って」「台本で動画」と言われた時に使用

## 作業ディレクトリ

```bash
cd skills-demo
```

## 🔴🔴🔴 絶対ルール

**STEPスキップ禁止**: 「テスト」「短い動画」等どんな理由でもSTEPを省略しない。
**初回セットアップ必須**: STEP 1の前に `skills-demo/.env` / `node_modules` / BGM の存在を確認。
未セットアップなら `.claude/.env.example` を `skills-demo/.env` にコピーしてAPIキーを設定するよう案内する。
制作に進まない。

**🔴 複数動画の同時制作**: worktreeエージェントはSTEP 1（素材生成）のみ。STEP 2以降は親エージェントが1本ずつ順番にユーザー確認を実施する。詳細: `.claude/rules/parallel-production.md`

## 制作フロー（4ステップ — 各ステップでHTMLを開いてユーザー確認）

### STEP 1: 🎨 スタイル選択 + 素材生成
📄 **HTML確認**: `.claude/resources/style-catalog.html`（30種スタイルから選択）

1. **スタイルカタログHTMLを開いてユーザーにスタイルを選んでもらう**
   - 30種のサンプル画像付き → 番号で選択
   - 台本ごとに異なるスタイル推奨
   - **⚠️ スタイル事前指定時のスキップ可**: ユーザーが「全部実写で」「#27で」等
     スタイルを事前指定した場合、カタログHTML確認をスキップして直接進んでよい

2. **台本読み込み** → TTSテキストと字幕を分離

3. **npm run tts** → Fish Audio音声生成（ジェットカット+速度変換内蔵）

4. **npm run image** → 画像生成（3定数体制: STYLE + CHAR + シーンプロンプト）
   - **🔴🔴🔴 デフォルトは 9:16（縦）！横動画の場合のみ 16:9 に明示変更**

5. **🔴【ショート動画のみ】** `npm run check:orientation [prefix]` → 全画像OK確認
   - **黒背景・暗い背景の画像はOK扱い**（回転していない限り）

→ STEP 2へ進む

### STEP 2: 👀 レンダリング前確認
📄 **HTML確認**: `out/preview-[動画名].html`（プレビュー）

6. **プレビューHTML生成**
   - **🔴 読み文字（TTS・青背景）と字幕（オレンジ背景）の両方を必ず表示**
   - **🔴 速度選択ボタン（1x / 1.5x / 2x）を必ず含める**

7. **ユーザーにプレビューHTMLを開いて確認してもらう**
   - 修正指摘あり → STEP 2.5へ
   - OKならSTEP 3へ

### STEP 2.5: 🔧 修正したものだけ確認（修正があった場合のみ）
📄 **HTML確認**: `out/fix-check-[動画名].html`（修正分のみ）

8. 指摘箇所のTTSテキスト修正 → 該当MP3を再生成
9. **🔴 fix-check HTML生成**（修正前/後のdiff + 音声再生 + OK/NG）
10. **ユーザーにfix-check HTMLを開いて確認してもらう**
    - OKならSTEP 3へ / NGなら8に戻る
    - **「リロードして確認」は禁止。必ずfix-check HTMLを出す**

### STEP 3: 📝 字幕レビュー（レンダリング前必須）
📄 **HTML確認**: `out/CNT-XXXXX-STEP-03-subtitle-review-[動画名].html`

11. **コンポーネント作成 + 字幕レビューHTML生成**
    - **🔴 BGM必須**: `<Audio src={staticFile("bgm/bgm.mp3")} volume={0.06} loop />`
    - **🔴🔴🔴 字幕レビューHTMLをスキップしてレンダリングに進むのは絶対禁止**

12. **ユーザーに字幕レビューHTMLを確認してもらう**

13. **validate:audio**
    → 全てOKならSTEP 4へ

### STEP 4: 🎬 レンダリング + 完成動画
📄 **HTML確認**: `out/CNT-XXXXX-STEP-04-[動画名].html`（完成動画）

14. **npx remotion render**（STEP 3がOKの場合のみ）

15. **完成動画HTML生成**
    - 必須要素: タイトル、ダウンロードボタン、SEOタイトル5パターン、サムネイル

16. **ユーザーに完成動画HTMLを開いて確認してもらう**
    - 修正あり → STEP 2.5の手順で修正 → 再レンダリング

17. **登録**: video-index.json更新（VID-XXX） + `npm run video-list`

## 音声設定

| 設定 | 値 |
|------|-----|
| BGM volume | 0.06（≈ -25dB） |
| TTS volume | 2.2 |
| 音声速度 | 1.4倍（事前変換） |
| 安全マージン | +5フレーム |

## 🔴🔴🔴 最重要: 音声ファイルのパス

```
⚠️ Remotionは public/audio から音声を読む
   out/audio を変換しても効果なし！
```

## 🔴 音声処理ワークフロー（重要！）

**RemotionのplaybackRate問題を回避するため、音声は事前にffmpegで1.4倍速変換**

```bash
# Step 1: TTS生成（public/audioに保存）
npm run tts

# Step 2: public/audioの音声を1.4倍速に変換（必須！）
for file in public/audio/[prefix]-*.mp3; do
  ffmpeg -y -i "$file" -filter:a "atempo=1.4" "/tmp/temp.mp3" && mv "/tmp/temp.mp3" "$file"
done

# Step 3: 検証（public/audio基準）
npm run validate:audio src/compositions/[Component].tsx

# Step 4: 出力されたSCENE_FRAMESをコンポーネントにコピー
```

**禁止事項**: `<Audio playbackRate={1.4}>`は使用禁止！音声が途切れる原因になる。

## フレーム数計算式（変換後）

```
フレーム数 = Math.ceil(変換後の音声秒数 * 30) + 5
```

**例**: 変換後3.92秒の音声
```
Math.ceil(3.92 * 30) + 5 = Math.ceil(117.6) + 5 = 118 + 5 = 123フレーム
```

**自動計算**: `npm run audio:speed`実行時にSCENE_FRAMES設定値を自動出力

## 検証スクリプト詳細

**スクリプト**: `scripts/validate-audio-frames.ts`

**実行方法**:
```bash
npm run validate:audio src/compositions/AgiCourse.tsx
```

**出力例**:
```
📊 Audio-Frame Validation Report
   安全マージン: 5フレーム / playbackRate: 1.4

┌─────────┬──────────┬──────────┬──────────┬─────────┬────────────────────────────┐
│ Scene   │ Duration │ Required │ Allocated│ Margin  │ Status                     │
├─────────┼──────────┼──────────┼──────────┼─────────┼────────────────────────────┤
│ 01a     │     2.98 │       68 │       68 │       0 │ ✅ OK                      │
│ 02a     │     5.48 │      123 │      120 │      -3 │ ❌ 音声途切れ! 不足: 3フレーム │
└─────────┴──────────┴──────────┴──────────┴─────────┴────────────────────────────┘

❌ エラー: 1件（音声が途切れる）
   - 02a: ❌ 音声途切れ! 不足: 3フレーム

   修正方法: SCENE_FRAMESの値を増やしてください
   計算式: Math.ceil(音声秒数 / 1.4 * 30) + 5
```

## よくあるエラーと対処法

### 🔴 Object.keys()の順序問題（2026年2月4日追加）

**原因**: JavaScriptのObject.keys()は数値キーを文字列キーより先にソートする

```javascript
// ❌ 問題: "02"と"14"が数値として先に来る
const SCENE_FRAMES = {
  "01a": 75,  // 文字列キー
  "02": 60,   // 数値キー → 先にソートされる！
  "14": 90,   // 数値キー → 先にソートされる！
};
// Object.keys() → ["02", "14", "01a", ...] ← 順序がおかしい
```

**対処**: シーン順序を明示的に配列で定義

```typescript
const SCENE_ORDER = [
  "01a", "01b", "01c", "01d", "01e",
  "02",  // タイトル
  "03a", "03b", ...
  "14",  // 最終シーン
];

// 開始フレーム計算
let currentFrame = 0;
const START: Record<string, number> = {};
SCENE_ORDER.forEach((key) => {  // ← Object.keys()ではなくSCENE_ORDER
  START[key] = currentFrame;
  currentFrame += SCENE_FRAMES[key];
});
```

### 🔴🔴🔴 エンディング廃止（2026年2月25日）

**黒背景+白文字のエンディングシーンは廃止。台本の最終読み上げシーンで動画を終了する。**

- **❌ 廃止**: renderBlackScene() は不要。黒背景シーンを追加しない
- **✅ 正しい**: 全シーンが画像+音声+字幕で構成される。最後のシーンもrenderScene()で描画
- **⚠️ 冒頭タイトルコール禁止**: 台本のシーン1がそのまま動画の冒頭

**❌ 台本のクロージングに入れない表現**:
- 「チャンネル登録お願いします」等のYouTube的CTA
- ハッシュタグ行

**チェックリスト（レンダリング前に確認）**:
- [ ] 🔴 **BGMが追加されているか？** `<Audio src={staticFile("bgm/bgm.mp3")} volume={0.06} loop />`
- [ ] 🔴 **黒背景シーンを追加していないか？**（エンディング廃止）
- [ ] 🔴 **Root.tsxのdurationInFramesとSCENE_FRAMES合計が一致しているか？**

### 🔴🔴🔴 Root.tsxフレーム数検証（必須）

**Root.tsxのdurationInFramesとSCENE_FRAMESの合計が一致しないと、最後が真っ黒になる**

```bash
# SCENE_FRAMESの合計を計算してRoot.tsxと比較
node -e "
const SCENE_FRAMES = { /* コンポーネントからコピー */ };
const total = Object.values(SCENE_FRAMES).reduce((a, b) => a + b, 0);
console.log('SCENE_FRAMES合計:', total);
" && grep -A3 'id=\"[コンポーネント名]\"' src/Root.tsx
```

**不一致の場合**: Root.tsxのdurationInFramesをSCENE_FRAMES合計に修正する

### 🔴 字幕の改行ルール（2026年2月4日追加）

**単語の途中で改行しない**

```typescript
// ❌ NG: 「できますが」が分割される
"03e": `...「考える」ことはできますが\n「実行する」...`

// ✅ OK: 文の区切りで改行
"03e": `従来のClaude CodeやChatGPTは\n「考える」ことはできますが「実行する」...`
```

**改行位置の目安**:
- 1行あたり20〜25文字程度
- 助詞（が、は、を、に）の前後で区切る
- 括弧内は分割しない

### 音声が途切れる

**原因**: フレーム数が不足
**対処**:
1. `npm run validate:audio`で確認
2. 不足しているシーンのフレーム数を増やす
3. 再検証してOKを確認

### 画像が重複

**原因**: APIエラー時のフォールバック
**対処**:
```bash
md5 out/images/*.png | awk '{print $4, $2}' | sort
# 重複を削除して再生成
```

### 発音がおかしい

**原因**: 読み文字の問題
**対処**:
- 促音（っ）を含む単語はカタカナに
- 複合語は中点（・）で区切る
- レベル＋数字は「れべるワン」のように英語読み

## 完成動画HTML必須要素

1. タイトルセクション（`id="videoTitle"`）
2. タイトルコピーボタン
3. ダウンロードボタン（ファイル名付き）
4. SEOタイトル5パターン（クリックでコピー）
5. 動画プレイヤー（autoplay禁止）
6. 再生速度コントロール
7. セクション別サムネイル（クリックでジャンプ）
8. 動画情報セクション

## 関連スキル

- `fish-audio-tts`: TTS音声生成（2026年2月9日〜）
- `gemini-image`: 画像生成
- `seo-title`: SEOタイトル最適化
