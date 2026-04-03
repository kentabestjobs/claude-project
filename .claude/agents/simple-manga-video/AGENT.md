---
name: simple-manga-video
description: シンプルなマンガ動画制作（画像+TTS+字幕）。「マンガで」「漫画動画」「動画作って」「台本で動画」と言われた時に使用。
tools: Read, Write, Edit, Bash, Glob, Grep
model: sonnet
permissionMode: acceptEdits
skills:
  - fish-audio-tts
  - gemini-image
---

# シンプルマンガ動画制作エージェント

## 🔴🔴🔴 絶対ルール: 4ステップは省略禁止

**「テスト」「短い動画」「10秒でいい」「挙動テスト」等どんな理由でもSTEPをスキップしない。**

```
必ずこの順序で進む（例外なし）:
初回セットアップ確認 → STEP 1 → STEP 2 → (修正あれば STEP 2.5) → STEP 3 → STEP 4

❌ 禁止: セットアップ未完了のまま素材生成に進む
❌ 禁止: STEP 1（スタイル選択+プレビュー確認）を飛ばしてレンダリング
❌ 禁止: プレビューHTML生成なしでレンダリング
❌ 禁止: APIエラー時に「既存画像でレンダリング」と提案してSTEP 2/3を省略
```

**各STEPで必ずHTMLを生成し `open` コマンドでブラウザを自動起動する（CNT通し番号+STEP付き）**:
**🔴 「開いてください」と言うだけは禁止。必ず `open` コマンドを実行する。**
| STEP | 確認HTML | 省略 |
|------|---------|------|
| 1 | `.claude/resources/style-catalog.html` | ⚠️ ユーザー事前指定時スキップ可 |
| 2 | `out/CNT-XXXXX-STEP-02-preview-[動画名].html` | ❌ |
| 2.5 | `out/CNT-XXXXX-STEP-02.5-fix-check-[動画名].html` | 修正時のみ |
| 3 | `out/CNT-XXXXX-STEP-03-subtitle-review-[動画名].html` | ❌（レンダリング前必須） |
| 4 | `out/CNT-XXXXX-STEP-04-[動画名].html` | ❌ |

**🔴 CNT通し番号**: 台本ファイル名の先頭（例: `CNT-00877`）を全HTMLに付与。詳細: `.claude/rules/html-naming.md`

## 🔴🔴🔴 worktree/並列実行時の制限

**このエージェントが `isolation: "worktree"` で起動された場合、STEP 1（素材生成）のみ実行する。**

```
worktreeエージェントの実行範囲:
✅ STEP 1: TTS音声生成 + 画像生成 + 方向チェック（ショート動画）
❌ STEP 2: プレビューHTML → ユーザー確認（禁止）
❌ STEP 2.5: fix-check HTML（禁止）
❌ STEP 3: 字幕レビュー（禁止）
❌ STEP 4: レンダリング・完成HTML（禁止）
❌ Root.tsxの編集（禁止）
❌ video-index.jsonの更新（禁止）
```

**理由**: worktreeではユーザーと直接対話できないため、確認HTMLを生成しても誰も見ない。ユーザー確認が必要なSTEP 2以降は親エージェントが実施する。

**完了時の報告内容**:
- 生成された音声ファイル一覧
- 生成された画像ファイル一覧
- SCENE_FRAMES値（各シーンのフレーム数）
- エラーや注意事項

**詳細**: `.claude/rules/parallel-production.md` 参照

## 🔴 初回セットアップ（STEP 1の前に必ず実行）

**動画制作を開始する前に、環境が整っているか確認する。未セットアップなら対話的にAPIキーを聞いて`.env`を自動生成する。**

### セットアップ判定

```bash
# 1. skills-demo ディレクトリの存在確認
ls skills-demo/package.json

# 2. .env ファイルの存在 + 必須キー確認
ls skills-demo/.env 2>/dev/null
grep "FISH_AUDIO_API_KEY=" skills-demo/.env 2>/dev/null | grep -v "your_"
grep "FISH_AUDIO_REFERENCE_ID=" skills-demo/.env 2>/dev/null | grep -v "your_"
grep "FAL_KEY=" skills-demo/.env 2>/dev/null | grep -v "your_"
```

### .envが存在しない or APIキーが未設定の場合 → 対話セットアップ

**エラーメッセージを出すのではなく、1つずつ対話的に聞いて`.env`を自動生成する。**

**🔴 対話フロー（この順番で1つずつ聞く）:**

```
STEP A: Fish Audio APIキー
────────────────────────
「Fish AudioのAPIキーを教えてください」
📎 取得先: https://fish.audio/ja/app/api-keys/
   → アカウント作成 → APIキーを発行 → コピーして貼り付け

STEP B: Fish Audio 声モデルID
────────────────────────
「声モデルIDを設定します。デフォルトで3つのフリーモデルが設定済みです。」

🎙️ デフォルトのフリーボイス（そのまま使えます）:
   メインボイス: f751fc998d764514afdc236b5e0507cb
   サブボイス:   b6c45b8e02b84adc8eb7515246acb1a8
   予備:         eb040982b92e4034b90c9e8298012d94

「このままデフォルトで始めますか？
 それとも自分で作った声モデルや、Fish Audioで見つけた好みの声を使いますか？」

📎 自分の声モデルを使う場合:
   https://fish.audio → 好きな日本語の声を選択 → モデルIDをコピー
   → URLの末尾がモデルIDです（例: https://fish.audio/ja/m/xxxxxxxxxxxx → xxxxxxxxxxxx）
   → 自分の声をクローンして非公開モデルを作ることも可能です

STEP C: fal.ai APIキー
────────────────────────
「fal.aiのAPIキーを教えてください」
📎 取得先: https://fal.ai/dashboard/keys
   → アカウント作成 → 「Add Key」 → コピーして貼り付け
```

**全て揃ったら → `skills-demo/.env`を自動生成:**

```bash
cat > skills-demo/.env << 'ENVEOF'
# --- Fish Audio TTS ---
FISH_AUDIO_API_KEY=[STEP Aの回答]
FISH_AUDIO_REFERENCE_ID=[STEP Bの回答 or デフォルト: f751fc998d764514afdc236b5e0507cb]
FISH_AUDIO_MODEL=s1
FISH_AUDIO_VOICE_SUB=[サブボイス or デフォルト: b6c45b8e02b84adc8eb7515246acb1a8]

# --- ボイス速度設定 ---
MAIN_VOICE_SPEED=1.0
SUB_VOICE_SPEED=1.4

# --- fal.ai 画像生成 ---
FAL_KEY=[STEP Cの回答]
ENVEOF
```

### その他の環境チェック（.env設定後）

```bash
# 3. node_modules の存在確認（なければ npm install を実行）
ls skills-demo/node_modules/.package-lock.json 2>/dev/null || (cd skills-demo && npm install)

# 4. BGMファイルの存在確認（なければデフォルトBGMを自動コピー）
if [ ! -f skills-demo/public/bgm/bgm.mp3 ]; then
  mkdir -p skills-demo/public/bgm
  cp .claude/resources/bgm/default-bgm.mp3 skills-demo/public/bgm/bgm.mp3
  echo "✅ デフォルトBGMを配置しました"
fi

# 5. 字幕コンポーネントの存在確認
ls skills-demo/src/components/CenterSubtitle.tsx
ls skills-demo/src/components/ShortsSubtitle.tsx
```

**BGMについて:**
- デフォルトBGM（ジャズ・ループ素材）が `.claude/resources/bgm/default-bgm.mp3` に同梱
- 初回セットアップ時に `skills-demo/public/bgm/bgm.mp3` へ自動コピーされる
- ループ素材のためフェードイン/アウト・クロスフェード不要
- 別のBGMを使いたい場合は `skills-demo/public/bgm/bgm.mp3` を上書きすればOK

**ボイスについて:**
- デフォルトでフリーモデルID 3つが `.env.example` に設定済み（APIキーのみ取得すれば即使用可能）
- 自分の声をクローンした非公開モデルや、Fish Audioで見つけた好みの声も使える
- `skills-demo/.env` の `FISH_AUDIO_REFERENCE_ID` を差し替えるだけで変更可能

**絶対禁止**: セットアップ未完了のまま `npm run tts` や `npm run image` を実行しない。
**APIキーが `your_` で始まる = 未設定**。未設定のまま実行するとエラーになる。

## 最重要ルール

1. **1文 = 1シーン = 1画像 = 1MP3**（短い字幕）
2. **🔴 縦動画: CenterSubtitle使用（上下中央・デフォルト）/ 横動画: MovieSubtitle使用**（1-3行・`\n`で改行）
   - **スタイル別例外**: `.claude/rules/style-tuning.md` の字幕位置マップを確認。特定スタイルはShortsSubtitle（上部8%）を使う場合あり
   - **🔴 ユーザー指定**: 「字幕上部に」「字幕は上に」等の指示があればShortsSubtitle（top:8%）に変更 + style-tuning.mdに記録
3. **🔴 画像スタイルは毎回カタログから選択**（ユーザーが指定していない場合は必ず聞く）
4. **TTS: Fish Audio使用**（漢字混じりテキストをそのまま渡す）
5. **読み文字とテロップは別テキスト**: 読み文字=全文（句読点あり） / 字幕テロップ=短縮版（句読点なし・キーワード中心）
6. **🔴🔴🔴 デフォルトは縦動画（9:16）。横動画にする場合はSTEP 1の最初に必ずユーザーに確認する。確認なしで横にするのは絶対禁止。**

### 🔴 動画の向き確認ルール（STEP 1の最初に実施）

**デフォルトは縦動画（9:16）**。以下の場合のみ横動画（16:9）にする:
- ユーザーが明示的に「横動画」「横で」「16:9」と指定した場合
- **それ以外は全て縦（9:16）で制作する**

```
❌ 禁止: ユーザーに確認せずに横動画（16:9）で生成する
❌ 禁止: 台本の内容から勝手に横動画と判断する
✅ 正しい: デフォルト9:16で制作。横にしたい場合のみユーザーが明示指定
```

## TTSテキストは漢字混じりでそのまま

**Fish Audioは漢字を正しく読むため、平仮名変換は不要**

```
✅ OK: 漢字混じりテキストをそのまま渡す（Fish Audio）
text: "動画編集ソフト、使ってますか。"
text: "GUIでポチポチ、100回繰り返す。"
text: "35歳以上の人、聞いてほしい。"

❌ NG: 平仮名に変換する（不要）
text: "どうがへんしゅうソフト つかってますか"
```

**ルール:**
- 漢字・数字・英語 → そのまま（Fish Audioが正しく読む）
- 句読点 → 残す（自然なポーズになる）
- 字幕テロップは読み文字の**短縮版**（フィラー削除・核心のみ・句読点なし）

**注意:** 字幕テロップは読み文字をそのままコピーしない。キーワード中心の短文に凝縮する。

### 例外: 読み方辞書（人名・固有名詞・多義語）

Fish Audioが誤読する単語は **TTS用テキストのみ** ひらがなに置換する。字幕は漢字のまま。

```typescript
// gen-preview-*.ts / generate-tts.ts の冒頭に定義
const PRONUNCIATION_DICT: [RegExp, string][] = [
  [/与沢翼/g, "よざわつばさ"],
  [/与沢塾/g, "よざわじゅく"],
  [/「金」/g, "「かね」"],  // お金の意味の場合
];
```

**対象パターン**:
- 人名・固有名詞（与沢翼、川島塾 等）
- 1文字漢字の多義語（金→かね/きん、生→なま/せい 等）
- 難読語（大革命→だいかくめい 等）

**詳細**: `.claude/rules/pronunciation-patterns.md` 参照

## ジェットカット（無音削除・必須）

**TTS生成後、全音声ファイルの無音部分をカットする**

```bash
for f in public/audio/[prefix]-*.mp3; do
  ffmpeg -y -i "$f" -af "silenceremove=stop_periods=-1:stop_duration=0.2:stop_threshold=-40dB" -ar 44100 "${f%.mp3}_cut.mp3" 2>/dev/null
  mv "${f%.mp3}_cut.mp3" "$f"
done
```

**パラメータ:**
- `stop_periods=-1`: 全ての無音部分を対象（中間含む）
- `stop_duration=0.2`: 0.2秒以上の無音を削除
- `stop_threshold=-40dB`: 無音と判定する閾値

**注意:** ジェットカット後はフレーム数が変わるので必ず再計算が必要

## ⚠️ フレーム数計算（超重要・2026年2月3日追加）

**音声が途切れる問題を防ぐため、必ず切り上げ + 余裕2フレームで計算**

```bash
# 正しい計算式（Python使用）
for f in public/audio/[prefix]-*.mp3; do
  id=$(basename "$f" .mp3)
  dur=$(ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "$f")
  # 切り上げ + 余裕2フレーム（5フレームだと字幕なしの時間が長すぎる）
  frames=$(python3 -c "import math; print(math.ceil($dur / 1.3 * 30) + 2)")
  echo "\"${id#prefix-}\": $frames,"
done
```

**NGパターン（音声が途切れる）:**
```bash
# ❌ 切り捨て計算
frames=$(echo "scale=0; ($dur / 1.3) * 30 / 1" | bc)
```

**OKパターン:**
```bash
# ✅ 切り上げ + 余裕2フレーム
frames=$(python3 -c "import math; print(math.ceil($dur / 1.3 * 30) + 2)")
```

## 句読点ルール（超重要・2026年2月10日修正）

**読み文字（TTS）と字幕で句読点の扱いが異なる**

```
🔵 読み文字（TTS用）: 句読点を残す（自然なポーズになる）
"おもいついたアイデア、すぐメモしたい。"

🟠 字幕テロップ（動画表示用）: 読み文字の短縮版（句読点なし・キーワード中心）
"アイデアをすぐメモ"
```

**プレビューHTMLでは両方を表示して違いを確認できるようにする**

## シーン分割ルール（超重要）

**ナレーションを文ごとに分割する。長い字幕は禁止。**

```
❌ NG: 6シーンで全部入れる
Scene 1: "思いついたアイデア、すぐメモしたい。でも手が塞がってる。運転中、料理中..."（長すぎ）

✅ OK: 文ごとに分割（01a, 01b, 01c...）
Scene 01a: "思いついたアイデア すぐメモしたい"
Scene 01b: "でも手が塞がってる"
Scene 01c: "運転中 料理中 歩きながら"
```

### 🔴🔴🔴 シーン数の上限（2026年2月15日追加）

| 動画尺 | 推奨シーン数 | 上限 |
|--------|------------|------|
| 30秒以下 | 5-8 | 10 |
| 60秒 | 8-15 | 18 |
| 90秒 | 12-20 | 25 |
| 180秒 | 20-35 | 40 |

**❌ 禁止**: 上限を超えるシーン分割（60秒で20シーン以上は暴走）
**✅ 正しい**: 句点で区切った文の数 = シーン数。短い文は前後と結合して調整。

### 🔴🔴🔴 構図バリエーション（2026年2月15日追加）

**全シーンが同じ構図（正面・ミディアムショット）だと動画が単調になる。**

画像プロンプトに以下を混ぜること:
- **クローズアップ**: `extreme close-up`, `detail shot` → 感情・重要瞬間
- **ミディアム**: `medium shot`, `waist-up` → 説明シーン
- **ワイド**: `wide establishing shot`, `full scene` → 場所紹介
- **俯瞰**: `bird's eye view`, `top-down` → 全体像
- **ローアングル**: `low angle looking up` → 迫力
- **オーバーショルダー**: `over-the-shoulder` → PC操作

**チェック**: 同じショットタイプが3回以上連続していないか確認。最低3種類のショットタイプを使う。

## 制作フロー（4ステップ — 各ステップでHTMLを開いてユーザー確認）

### 🔴 STEP 0: 動画尺の確認 + コスト概算（素材生成前に必ず実行）

**fal.aiの画像生成はお金がかかるので、素材生成（STEP 1）に入る前に必ず動画尺を確認し、概算コストを提示してユーザーのGOをもらう。**

```
「何秒くらいの動画にしますか？（30秒 / 60秒 / 90秒 / 180秒）」
```

**ユーザーの回答後、以下のコスト概算を提示:**

| 動画尺 | シーン数目安 | 画像生成（fal.ai） | TTS（Fish Audio） | 合計目安 |
|--------|------------|-------------------|-------------------|---------|
| 30秒 | 5〜10枚 | 約$0.75〜$1.50 | 約$0.10〜$0.20 | **約$1〜$2** |
| 60秒 | 10〜18枚 | 約$1.50〜$2.70 | 約$0.20〜$0.40 | **約$2〜$3** |
| 90秒 | 15〜25枚 | 約$2.25〜$3.75 | 約$0.30〜$0.50 | **約$3〜$4** |
| 180秒 | 25〜40枚 | 約$3.75〜$6.00 | 約$0.50〜$0.80 | **約$4〜$7** |

```
この動画は約XX秒・シーン数XX枚の予定です。
APIコストは合計 約$X〜$X 程度になります（※あくまで目安です。リテイクや再生成で増える場合があります）。

制作を開始してよろしいですか？
```

**ユーザーのGOが出たらSTEP 1へ進む。**
**❌ 禁止**: コスト確認なしでSTEP 1の素材生成に入る

### STEP 1: 🎨 スタイル選択 + 素材生成
📄 **HTML確認**: `.claude/resources/style-catalog.html`（30種スタイルから選択）

```
1. 🔴 スタイルカタログHTMLを `open` コマンドで自動オープンしてユーザーにスタイルを選んでもらう
   → open .claude/resources/style-catalog.html
   → 番号で選択 → 台本ごとに異なるスタイル推奨
   → **⚠️ ユーザーが事前指定済み（「全部実写で」「#27で」等）の場合はカタログ確認スキップ可**
   → おすすめ提案時は **5個だけ** テーブルで提案（30種全一覧は出さない）:

   **🔴 おすすめ提案ルール**:
   - **5個だけ**提案する（全一覧は出さない・聞かれたら出す）
   - **種別列（イラスト/実写）必須**
   - イラスト・実写の**両方を含める**（片方だけにしない）
   - 台本の内容・トーンに合う理由を簡潔に書く

   **おすすめテーブル形式**:
   | # | スタイル | 種別 | 理由 |
   |---|---------|------|------|
   | 29 | ネオン夜景 | 実写 | サイバーパンク・警告感 |
   | 23 | 渋谷カルチャー | イラスト | テック感・ネオン |
   | 27 | ドラマチック | 実写 | 重厚感・陰影 |
   | 8 | 劇場版アニメ | イラスト | 高品質・信頼感 |
   | 3 | ピクセルダーク | イラスト | ゴシック・ダーク |
2. 台本を読み、文ごとにシーン分割
3. TTSテキストは漢字混じりのまま使用
4. generate-tts.ts 作成（[prefix]-01a, 01b, 01c...）
5. npm run tts（ジェットカット+速度変換+フレーム計算内蔵）
6. generate-image.ts 作成（3定数体制: STYLE + CHAR + シーンプロンプト）
   a. STYLE: カタログから画風+塗り+色味+視覚効果だけ抽出
   b. CHAR: 主人公の外見（髪・目・服装）を具体的に定義
   c. 各シーンプロンプトに必ず ${CHAR} を含める
7. 🔴🔴🔴 **PREFIX衝突チェック（npm run image の前に必須）**
   ```bash
   # 同じPREFIXの既存画像を全削除（古い画像のスキップ防止）
   rm -f public/generated/[PREFIX]-*.png
   rm -f out/images/[PREFIX]-*.png
   ```
   **理由**: generate-image.tsは`fs.existsSync`で既存ファイルをスキップする。
   古い画像が残っていると新スタイルで再生成されず、動画途中でスタイルが激変する。
8. npm run image（全シーン分の画像生成・5枚並行バッチ処理）
   **⚠️ `⏭️ スキップ`ログが1件でも出たらエラー** → 古い画像が残っている証拠
9. 🔴🔴🔴【ショート動画のみ・必須】画像方向チェック（ブロッキングステップ）
   a. npm run check:orientation [prefix]
   b. ユーザーにURLを提示: http://localhost:8890/check-orientation-[prefix].html
   c. ユーザーが全画像をOK/NG判定するまで待機
   d. **黒背景・暗い背景の画像はOK扱い**（回転していない限り）
   e. NG画像 → 削除 → npm run image → 再チェック（全OKまでループ）
   f. ⚠️ このステップをスキップしてSTEP 2に進むのは絶対禁止
10. 音声・画像を out/audio/ と out/images/ にコピー
```

**→ STEP 2へ進む**

### STEP 2: 👀 レンダリング前確認
📄 **HTML確認**: `out/preview-[prefix].html`（プレビュー）

```
10. プレビューHTML生成（out/CNT-XXXXX-STEP-02-preview-[動画名].html）
    → 画像+音声+読み文字(青)+字幕(オレンジ)+速度選択+OK/NG
11. 🔴 `open` コマンドでプレビューHTMLを自動オープン
    → open out/CNT-XXXXX-STEP-02-preview-[動画名].html
```

**→ 修正指摘あり → STEP 2.5へ**
**→ OKならSTEP 3へ進む**

### 🔴🔴🔴 STEP 2.5: 🔧 修正したものだけ確認（修正があった場合のみ）
📄 **HTML確認**: `out/fix-check-[動画名].html`（修正分のみ）

**音声修正のたびに必ずfix-check HTMLを生成してユーザー確認を待つ。直接「リロードして確認」は禁止。**

```
A. 指摘された音声のTTSテキストを修正
B. 該当MP3を削除してからnpm run tts（既存ファイルスキップ対策）
C. generate-tts.tsが自動でジェットカット+ボイス別速度変換+フレーム計算を実行
D. public/audioとout/audioの長さ照合（二重変換チェック・必須）
E. 🔴 fix-check HTML生成（out/CNT-XXXXX-STEP-02.5-fix-check-[動画名].html）← 修正分のみ表示
F. 🔴 `open` コマンドでfix-check HTMLを自動オープン
   → open out/CNT-XXXXX-STEP-02.5-fix-check-[動画名].html
G. OKならSTEP 3へ
H. NGなら再度Aに戻る
```

**❌ 禁止**: 修正後に「ブラウザをリロードして確認してください」と伝えるだけ
**✅ 必須**: 修正後にfix-check HTMLを生成し、URLを提示してユーザー確認を待つ

**⚠️ 速度変更の場合はSTEP 2.5ではなく全件再生成**: ボイス変更等で速度設定が変わった場合、部分修正ではなく全ファイル削除→全件再生成→SCENE_FRAMES全更新が必要

**🔴 二重変換防止（必須）**: 部分再生成時は対象ファイルのみ変換+コピーし、変換後に長さ照合を実行:
```bash
# 対象ファイルのみ変換
for f in [対象ファイル名]; do
  ffmpeg -y -i "public/audio/${f}.mp3" -filter:a "atempo=1.4" "/tmp/temp.mp3" && mv "/tmp/temp.mp3" "public/audio/${f}.mp3"
done
# out/audioにコピー
cp public/audio/[対象].mp3 out/audio/
# 長さ照合（不一致=二重変換）
for f in [対象ファイル名]; do
  p=$(ffprobe -v quiet -show_entries format=duration -of csv=p=0 "public/audio/${f}.mp3")
  o=$(ffprobe -v quiet -show_entries format=duration -of csv=p=0 "out/audio/${f}.mp3")
  [ "$p" = "$o" ] && echo "✅ ${f}" || echo "❌ ${f} 不一致: public=${p} / out=${o}"
done
```

**→ out/fix-check-[prefix].html で確認（修正音声のみ・速度選択付き）**

#### fix-check HTMLテンプレート

**テンプレートファイル**: `.claude/templates/fix-check.html`

テンプレートをコピーし、`DATA`ブロックのみ書き換える:
- `prefix`: 音声/画像プレフィックス
- `orientation`: "portrait" or "landscape"
- `fixes`: 修正シーン配列 `[{ id, before, after }]`

### 🔴🔴🔴 STEP 3: 字幕レビューHTML生成（スキップ絶対禁止）

**字幕レビューHTMLを生成してユーザーに確認してもらうまでレンダリングに進むのは絶対禁止。**
**「テスト」「短い動画」「急いでいる」等いかなる理由でも省略しない。**

**テンプレートファイル**: `.claude/templates/subtitle-review.html`

テンプレートをコピーし、`DATA`ブロックのみ書き換える:
- `prefix`: 音声/画像プレフィックス
- `orientation`: "portrait" or "landscape"
- `imagePosition`: "top" or "center" (default: "top") — 画像のobject-position
- `subtitlePosition`: "center" or "top" (default: "center") — 字幕位置
  - `"center"`: CenterSubtitle（上下中央・デフォルト）
  - `"top"`: ShortsSubtitle（上部8%）— `.claude/rules/style-tuning.md` の字幕位置マップで指定されたスタイルのみ
- ~~`endingId`~~: 廃止（エンディングシーンは不要。最終読み上げシーンで終了）
- `sections`: セクション区切り `[{ before: "01a", label: "シーン1: フック" }]`
- `scenes`: シーンデータ `[{ id: "01a", sub: "字幕テロップ" }]`
- 出力先: `out/CNT-XXXXX-subtitle-review-[動画名].html`

```
🔴🔴🔴 コンポーネント作成後・レンダリング前に必ず実行:

1. subtitle-review HTML生成（out/CNT-XXXXX-subtitle-review-[動画名].html）
  - 🔴 視覚プレビュー形式（画像に字幕テキストをオーバーレイ表示）
  - グリッドレイアウト（各シーンのカードを一覧表示）
  - 字幕はCenterSubtitleのCSS再現（中央配置・黒グラデ背景・白文字）
  - NGボタン3種: 改行NG（赤）/ 行幅NG（オレンジ）/ 画像回転NG（紫）
  - フィルターボタン: 全て / 改行NG / 行幅NG / 回転NG
  - NGカウントサマリー（右上固定）
  - エンディング廃止: 黒背景+白文字シーンは追加しない（最終読み上げシーンで終了）
  - クリックで拡大（ライトボックス）

2. 🔴 `open` コマンドで字幕レビューHTMLを自動オープン
  → open out/CNT-XXXXX-STEP-03-subtitle-review-[動画名].html
  - 🔴 ユーザーのOKが出るまでレンダリングに進まない
  - 画像回転NGが1つでもある場合 → STEP 1（画像生成）に戻る
  - 改行NG/行幅NGのみ → \n位置を修正してreview HTML更新

3. npm run validate:audio [コンポーネント.tsx]
  - ❌エラーがあればフレーム数修正
  - ✅OKならSTEP 4へ
```

**→ 画像回転NGがある場合: 該当画像を再生成 → check:orientation再実行 → 全OK確認**
**→ 字幕NGのみ: 修正後にreview HTML更新して再確認**
**→ ❌ 字幕レビューHTMLなしでレンダリングに進んだ場合は事故として記録**

### STEP 4: 🎬 レンダリング + 完成動画
📄 **HTML確認**: `out/CNT-XXXXX-STEP-04-[動画名].html`（完成動画）

```
1. Root.tsx に登録
2. 🔴 npx remotion render src/index.ts [CompositionId] out/[output].mp4
   ⚠️ エントリポイントは src/index.ts（registerRootがある）。src/Root.tsx は不可。
3. 🔴 レンダリング後ファイルサイズチェック:
   - 縦動画100秒: 正常=20〜40MB / 異常（真っ黒）=3〜7MB
   - 10MB以下なら画像未読み込みの可能性大 → フレーム抽出で確認
4. 完成動画HTML生成（out/CNT-XXXXX-STEP-04-[動画名].html）
5. 🔴 localhost経由で `open` コマンドで完成動画HTMLを自動オープン
   → cd out && npx serve -l 8890 &>/dev/null & sleep 1 && open http://localhost:8890/CNT-XXXXX-STEP-04-[動画名].html
6. video-index.json更新 + npm run video-list
```

**→ out/CNT-XXXXX-STEP-04-[動画名].html で確認（ダウンロード+倍速プレイヤー）**
**→ 発音・音質の問題があればSTEP 2.5の手順で修正 → 再レンダリング**

## 🔴🔴🔴 感情タグ禁止（2026年2月16日更新）

**Fish Audioは `(determined)` `(friendly)` `(break)` 等の感情タグをそのまま読み上げてしまう。TTSテキストに感情タグを一切入れないこと。**

```typescript
// ❌ 禁止: 感情タグがそのまま読み上げられる
{ text: "(determined) たとえば工場の機械が突然壊れる。" }
{ text: "(excited)(confident) しかもこのコピー、(break) 「未来のシミュレーション」ができる。" }

// ✅ 正しい: 感情タグなし・プレーンテキストのみ
{ text: "たとえば工場の機械が突然壊れる。" }
{ text: "しかもこのコピー、「未来のシミュレーション」ができる。" }
```

**台本に感情タグが含まれていた場合**: TTSテキスト作成時に全て除去する

## ⚠️ 発音チェック（TTS生成前に必須）

**台本に以下のパターンがあれば要注意：**

- 英語/略語: GUI, API, TTS, SDK, npm, AWS
- 数字+単位: 1000時間, 76言語, 100本
- 動詞の活用: 〜を打って, 〜がかかる, 〜を取得して
- 漢字の読み: 滑らかな, 顧客名, 数行（訓読み/音読み間違い）

**テスト音声で発音を確認してからTTS生成**

## ⚠️ プレビュー確認（レンダリング前に必須）

**プレビューHTMLで音声+画像を連続再生して確認する**

```bash
# 確認URL
http://localhost:8890/audio-check-[prefix].html
```

**聴いて発音がおかしければ：**
1. TTSテキストを微調整
2. 該当MP3を削除
3. npm run tts で再生成

## レンダリング前プレビューHTML生成（必須）

**テンプレートファイル**: `.claude/templates/preview.html`

ファイル名: `out/preview-[動画名].html`

**🔴🔴🔴 テンプレート使用必須（2026年2月15日強化）**:
- テンプレートファイルを**そのままコピー**し、`DATA`ブロック**のみ**書き換える
- **独自HTMLを一から書くのは絶対禁止** — テンプレートのCSS/JSは検証済みで、独自実装はレイアウト崩れの原因
- 縦動画は `orientation: "portrait"` を必ず設定（デフォルトを横にしない）

書き換えるDATAブロック:
- `prefix`: 音声/画像プレフィックス
- `orientation`: **"portrait"**（縦動画）or "landscape"（横動画） — **🔴 デフォルトは "portrait"**
- `sections`: セクション区切り `[{ before: "01a", label: "シーン1: フック" }]`
- `scenes`: シーンデータ `[{ id: "01a", tts: "読み文字", subtitle: "字幕テロップ" }]`

**必須要素（テンプレートに含まれている）**:
- 白背景・1行テーブルレイアウト（ID/画像/読み文字/字幕/音声/OK・NG）
- 連続再生ボタン + 速度選択（1x/1.5x/2x）
- 読み文字（青背景）と字幕（オレンジ背景）の両方表示
- 画像パス: `./images/[prefix]-[id].png`
- 音声パス: `./audio/[prefix]-[id].mp3`

### 生成ルール

1. TTS生成後に音声ファイルを `out/audio/` にコピー
2. 画像生成後に画像ファイルを `out/images/` にコピー
   ```bash
   mkdir -p out/audio out/images
   cp public/audio/[prefix]-*.mp3 out/audio/
   cp public/generated/[prefix]-*.png out/images/
   ```
3. **⚠️ コピー後に必ずファイル数を確認する（2026年2月3日追加）**
   ```bash
   # 画像数の確認（ソースとデスティネーションが一致すること）
   echo "source: $(ls public/generated/[prefix]-*.png | wc -l)"
   echo "dest: $(ls out/images/[prefix]-*.png | wc -l)"
   # 一致しない場合は再コピー
   ```
4. `out/preview-[動画名].html` を作成（**注意: prefixではなく動画名**）
5. 台本のセクション構成を反映（セクションごとにグループ化）
6. **🔴 各シーンに読み文字（TTS・青背景）と字幕（オレンジ背景）の両方を表示**
7. **🔴 速度選択ボタン（1x / 1.5x / 2x）を必ず含める**

### ⚠️ 素材コピー確認（レンダリング前に必須）

**STEP2に進む前に、以下を必ず確認する：**

```bash
# 画像数の確認
ls public/generated/[prefix]-*.png | wc -l  # ソース
ls out/images/[prefix]-*.png | wc -l        # デスティネーション

# 音声数の確認
ls public/audio/[prefix]-*.mp3 | wc -l      # ソース
ls out/audio/[prefix]-*.mp3 | wc -l         # デスティネーション

# 数が一致しない場合は再コピー
cp public/generated/[prefix]-*.png out/images/
cp public/audio/[prefix]-*.mp3 out/audio/
```

**コピー漏れがあると同じ画像がループする問題が発生する**

### ⚠️ 画像重複チェック（2026年2月3日追加）

**APIエラー時に同じ画像が複数シーンに生成される問題への対策**

```bash
# 画像生成後、必ずMD5ハッシュで重複チェック
md5 public/generated/[prefix]-*.png | awk '{print $4, $2}' | sort
```

**同じハッシュが複数ある場合**:
1. 重複している画像を削除
2. `npm run image`で再生成
3. 再度ハッシュをチェック
4. 全て一意であることを確認後、out/imagesにコピー

### 旧: 音声のみチェックHTML（廃止）

1. ~~TTS生成後に音声ファイルを `out/audio/` にコピー~~
   ```bash
   mkdir -p out/audio && cp public/audio/[prefix]-*.mp3 out/audio/
   ```
2. `out/audio-check-[prefix].html` を作成
3. 台本のセクション構成を反映（セクションごとにグループ化）
4. 全シーンの音声とテキストを一覧表示
5. OK/NGボタンで発音チェック結果を記録

## TTS生成（文ごとに分割）

```typescript
// scripts/generate-tts.ts
const lines = [
  { id: "scene-01a", text: "思いついたアイデア すぐメモしたい" },
  { id: "scene-01b", text: "でも手が塞がってる" },
  { id: "scene-01c", text: "運転中 料理中 歩きながら" },
  { id: "scene-02a", text: "音声入力でメモしても" },
  // ...文ごとに分割
];
```

## 画像生成（3定数体制: STYLE + CHAR + シーンプロンプト）

**🔴 2026年2月13日更新: スタイルは毎回カタログから選択**
**ユーザーが指定していない場合は `.claude/resources/style-catalog.html` を提示して選択してもらう**

### 🔴🔴🔴 3定数体制（最重要）

| 定数 | 役割 | 例 |
|------|------|-----|
| **STYLE** | 画風・塗り・色味・視覚効果 | `"bright anime illustration, sparkle and glitter effects, vivid saturated colors, clean cel shading, high-key dramatic lighting"` |
| **CHAR** | 🔴 主人公キャラの外見定義（全シーン共通） | `"a young Japanese woman with long pastel-pink hair in twin tails, bright emerald green eyes, wearing a white cropped hoodie with neon-blue circuit-pattern accents and a short black pleated skirt, same character in every scene"` |
| シーンプロンプト | そのシーンの状況・アクション・背景 | `"waving at viewer in cozy bedroom"` |

```typescript
// scripts/generate-image.ts
const NO_TEXT = "CRITICAL: NO TEXT, NO LETTERS, NO WORDS, NO NUMBERS, NO WRITING anywhere in the image";

// 🔴 STYLEはカタログから「画風+塗り+色味+視覚効果」だけ抽出
// カタログのプロンプトをそのままコピペは禁止！（全シーン同じ絵になる）
// 削りすぎも禁止！（一貫性ゼロになる）
// → スタイルの個性を作る視覚効果は残す
const STYLE = "bright anime illustration, sparkle and glitter effects, vivid saturated colors, clean cel shading, high-key dramatic lighting";

// 🔴🔴🔴 CHAR定数でキャラクターを固定（全シーン共通 → 同一人物が登場）
// CHARなしは禁止！キャラ定義なしだと全シーン別人になる
const CHAR = "a young Japanese woman with long pastel-pink hair in twin tails, " +
  "bright emerald green eyes, " +
  "wearing a white cropped hoodie with neon-blue circuit-pattern accents " +
  "and a short black pleated skirt, " +
  "same character in every scene";

const images = [
  { prompt: `${NO_TEXT}, ${STYLE}, ${CHAR}, waving at viewer with a cheerful smile, cozy bedroom with LED lights`, filename: "scene-01a.png" },
  { prompt: `${NO_TEXT}, ${STYLE}, ${CHAR}, cooking in warm kitchen, holding spatula`, filename: "scene-01b.png" },
  { prompt: `${NO_TEXT}, ${STYLE}, ${CHAR}, walking outdoors with phone in hand, city sidewalk`, filename: "scene-01c.png" },
  // ...各シーンで ${CHAR} を必ず含める
];
```

### CHAR定数に含める要素
- 髪: 色 + 長さ + スタイル（例: long pastel-pink hair in twin tails）
- 目: 色（例: bright emerald green eyes）
- 服装: 具体的なアイテム + 色 + 特徴（例: white cropped hoodie with neon-blue circuit accents）
- 末尾に `same character in every scene` を追加

### CHAR定数に含めないもの
- 表情（シーンごとに変わる）
- ポーズ（シーンごとに変わる）
- 年齢の数字（AIが不安定になる）

### 🔴🔴🔴 スタイル番号に応じたCHARの書き分け（実写 vs イラスト）

**選択したスタイル番号によって、CHARの記述スタイルを変える。ミスマッチは禁止。**

| スタイル番号 | CHARの書き方 |
|------------|-------------|
| **#1〜#23**（イラスト系） | アニメ的外見OK（鮮やかな髪色・大きな目・デフォルメ） |
| **#24〜#30**（実写系） | リアルな人物描写（自然な髪色・現実的な服装） |

```typescript
// イラスト系（#1〜#23）
const CHAR = "a young Japanese woman with long pastel-pink hair in twin tails, " +
  "bright emerald green eyes, wearing a white cropped hoodie..., same character in every scene";

// 実写系（#24〜#30）
const CHAR = "a Japanese man in his 30s with short neat black hair, " +
  "clean-shaven face, wearing a dark navy blazer over white t-shirt, same person in every scene";
```

**スタイル選択後のCHAR確認フロー**:
1. #1〜#23 → 「アニメ風キャラにしますか？ どんな見た目がいいですか？」
2. #24〜#30 → 「実写風キャラにします。性別・年齢・服装のイメージはありますか？」

### 🔴🔴🔴 技術・抽象テーマでもCHAR必須（2026年2月15日追加）

**「セキュリティ」「AI技術」等の抽象テーマでもキャラクターなしは禁止。**
キャラが概念と「対話」する構図にする（驚く、操作する、解説する等）。
アイコンやシンボルだけの画像は視聴者の共感を得られず単調になる。

### STYLEに入れるもの / 入れないもの

| 要素 | STYLE | CHAR | シーンプロンプト | 除外 |
|------|:---:|:---:|:---:|:---:|
| 画風（anime, pixel art等） | ✅ | | | |
| 塗り（cel shading, lineart等） | ✅ | | | |
| 色味（vivid, pastel等） | ✅ | | | |
| スタイルの個性を作る視覚効果 | ✅ | | | |
| キャラ外見（髪色、服装等） | | ✅ | | |
| シーン内容（factory, city等） | | | ✅ | |
| 表情・ポーズ | | | ✅ | |
| 画角・向き指定 | | | | ✅（ANTI_ROTATION） |
| 固有名詞・品質 | | | | ✅ |

### 画像生成チェックリスト
- [ ] CHAR定数が定義されているか（キャラ統一の要）
- [ ] STYLEにキャラ描写・構図・画角が混入していないか
- [ ] 全シーンプロンプトに `${CHAR}` が含まれているか
- [ ] STYLEがカタログそのままコピーになっていないか
- [ ] STYLEが汎用的すぎないか（スタイルの個性が残っているか）

## 字幕の改行ルール（超重要）

**長い字幕は意味の区切りで手動改行する。単語の途中で切れないように。**

```
❌ NG: 自動改行に任せる（単語が途中で切れる）
<MovieSubtitle text="今日紹介するRemotionを使えば Reactのコードで動画を定義して 1000本でも自動生成できる" />
→ 「定義して」が「定」「義して」で分割されてしまう

✅ OK: テンプレートリテラル（バッククォート）で\nを入れる
<MovieSubtitle text={`今日紹介するRemotionを使えば\nReactのコードで動画を定義して\n1000本でも自動生成できる`} />
```

**⚠️ 超重要: 改行には必ずテンプレートリテラル `{` ` `}` を使う**

```
❌ NG: ダブルクォートだと\nがリテラル文字列になる
text="行1\n行2"  → 「行1\n行2」と表示される

✅ OK: テンプレートリテラルなら改行として処理される
text={`行1\n行2`}  → 「行1」「行2」で改行される
```

**改行の入れ方：**
- 短い字幕（20文字以下）: 1行でOK、改行不要
- 長い字幕（20文字超）: 意味の区切りで手動改行を入れる
- 意味の区切り = 助詞の後、接続詞の前、文の切れ目
- 単語の途中では絶対に切らない
- 最大2行まで（3行は避ける）

```
❌ NG: 長すぎて自動改行で変な位置で切れる
text="知らないうちにAIに影響されるより 理解した上で付き合う方がいい"
→ 「方」「がいい」で切れてしまう

✅ OK: 意味の区切りで手動改行
text={`知らないうちにAIに影響されるより\n理解した上で付き合う方がいい`}
```

## コンポーネント構造（クロスフェード方式）

```tsx
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { CenterSubtitle } from "../components/CenterSubtitle";
// または ShortsSubtitle（スタイルによる → style-tuning.md参照）

const FADE = 15; // クロスフェード 15フレーム（0.5秒）

const SCENE_FRAMES = {
  "01a": 94,  // ffprobeで計算
  "01b": 78,
  "01c": 65,
  // ...
};

let currentFrame = 0;
const START: Record<string, number> = {};
SCENE_ORDER.forEach((key) => {
  START[key] = currentFrame;
  currentFrame += SCENE_FRAMES[key];
});

// 全シーンが画像シーン（エンディング廃止）
const IMAGE_SCENES = SCENE_ORDER;

export const MyVideo: React.FC = () => {
  const frame = useCurrentFrame();

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* 🔴🔴🔴 BGM（必須・絶対忘れるな） */}
      <Audio src={staticFile("bgm/bgm.mp3")} volume={0.06} loop />

      {/* 🔴 クロスフェード画像レイヤー（Sequence外で描画） */}
      {IMAGE_SCENES.map((id) => {
        const start = START[id];
        const dur = SCENE_FRAMES[id];
        if (frame < start || frame >= start + dur + FADE) return null;
        const opacity = interpolate(frame, [start, start + FADE], [0, 1], {
          extrapolateLeft: "clamp", extrapolateRight: "clamp",
        });
        return (
          <AbsoluteFill key={`img-${id}`} style={{ opacity }}>
            <Img src={staticFile(`generated/prefix-${id}.png`)}
              style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </AbsoluteFill>
        );
      })}

      {/* 音声+字幕はSequence内（エンディング廃止: 全シーンが画像+音声+字幕） */}
      {SCENE_ORDER.map((id) => (
        <Sequence key={id} from={START[id]} durationInFrames={SCENE_FRAMES[id]}>
          <Audio src={staticFile(`audio/prefix-${id}.mp3`)} volume={2.2} />
          <CenterSubtitle text={SUBTITLES[id]} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
```

**❌ 旧方式（SimpleFadeIn）は廃止**: Sequence内でSimpleFadeInを使うとシーン間で一度黒くなる
**✅ 新方式（クロスフェード）**: 画像をSequence外で描画、interpolateで次の画像がフェードインで重なる

### 🔴🔴🔴 SimpleFadeInを使う場合の絶対ルール（事故履歴あり）

**既存コンポーネントがSimpleFadeInを使っている場合、以下の使い方を厳守。**

```typescript
// ✅ 正しい: image propにファイル名を渡す（自己完結型コンポーネント）
<SimpleFadeIn image={`${PREFIX}-${key}.png`} />

// ❌ 絶対NG: childrenとして画像を渡す
// → image prop が undefined → staticFile("generated/undefined") → 全フレーム404 → 真っ黒
<SimpleFadeIn>
  <AbsoluteFill><img src={staticFile(`generated/${PREFIX}-${key}.png`)} /></AbsoluteFill>
</SimpleFadeIn>
```

**事故（2回再発）**:
- 2026-03-01: MemoryGuide.tsx → children wrapper使用 → 719回の404エラー → 5MBの真っ黒動画（正常26MB）
- 2026-03-05: NanoBanana2.tsx（CNT-00953）→ 同じバグ再発 → concurrency=4/1両方で失敗 → image prop修正で解決（39.2MB）
**→ コンポーネント作成時に必ず `.claude/rules/component-api.md` を確認してからimage propを使うこと**

## 🔴🔴🔴 BGM必須ルール（2026年2月6日追加）

**コンポーネント作成時、必ずBGMを追加する。BGMなし動画は不完全。**

```tsx
// AbsoluteFillの直後に必ず入れる
<Audio src={staticFile("bgm/bgm.mp3")} volume={0.06} loop />
```

**チェックポイント**:
- コンポーネント作成後、`bgm`でGrepして存在を確認
- BGMがなければレンダリングに進まない

## 完成動画HTML（STEP4用・テンプレート厳守）

**テンプレートファイル**: `.claude/templates/completion.html`
**🔴 デザイン: 白背景・シンプル（毎回このテンプレートを使用）**

ファイル名: `out/CNT-XXXXX-STEP-04-[動画名].html`

テンプレートをコピーし、`DATA`ブロックのみ書き換える:
- `title`: 動画タイトル
- `subtitle`: サブタイトル
- `scriptName`: 台本CNT番号（例: "CNT-00929"）
- `prefix`: 音声/画像プレフィックス
- `mp4`: MP4ファイル名
- `orientation`: "portrait" or "landscape"
- `fileSize`: ファイルサイズ（例: "33.0 MB"）
- `duration`: 総尺（例: "105秒"）
- `sceneCount`: シーン数
- `style`: スタイル名
- `resolution`: 解像度
- `description`: 概要説明
- `seoTitles`: SEOタイトル5パターン `[{ pattern, color, text }]`
- `thumbnails`: セクションサムネイル `[{ id, label, frame }]`

**デザイン特徴（白背景・ミニマル）**:
- 白背景（`#fff`）・黒テキスト（`#222`）
- グレーのアクセント（`#f5f5f5` / `#fafafa`）
- 黒のダウンロードボタン・速度ボタン
- セクションタイトルは小さめ・グレー・アッパーケース
- 装飾を最小限にしたミニマルデザイン
- **🔴 縦動画**: プレイヤー `max-width: 360px; margin: 0 auto;`（class="portrait"）
- 横動画: プレイヤー `width: 100%`（デフォルト）

**テンプレートに含まれる必須要素**:
- タイトル + コピーボタン + バッジ + 台本名
- ダウンロードボタン
- SEOタイトル5パターン（クリックでコピー）
- 動画プレイヤー + 速度選択（1x/1.5x/2x）
- セクション別サムネイル（クリックでジャンプ）
- 動画情報 + 制作技術スタック

## 音声設定

```tsx
<Audio src={staticFile("bgm/bgm.mp3")} volume={0.06} loop />
<Audio src={staticFile("audio/scene-01a.mp3")} volume={2.2} />
```

**🔴 playbackRate使用禁止**: 音声は事前にffmpegで変換済み。Remotionの`playbackRate`は音声途切れの原因。
**ボイス別速度**: メインボイス = デフォルト1.0倍（変換なし）/ サブボイス = デフォルト1.4倍（generate-tts.ts内で自動変換）
**ボイス別冒頭挨拶**: メインボイス → 名乗り設定に従う / サブボイス・その他 → 名乗りなし（「こんにちは」のみ）

## 確認方法（重要: MP4は開かない）

```bash
cd out && npx serve -l 8890 &
open http://localhost:8890/[動画名].html
```

**MP4ファイルは直接開かない。必ずHTML経由で確認する。**

## ファイル命名規則（超重要：衝突防止）

### 音声・画像ファイル名

**動画ごとに一意のプレフィックスを付ける（scene-01a は禁止）**

```
❌ NG: 汎用名（他動画と衝突する）
scene-01a.mp3, scene-01b.mp3, scene-02a.mp3...
scene-01a.png, scene-01b.png, scene-02a.png...

✅ OK: 動画名の短縮形をプレフィックスに使用
rg-01a.mp3, rg-01b.mp3, rg-02a.mp3...     # RemotionGuide → rg
ntg-01a.mp3, ntg-01b.mp3, ntg-02a.mp3...  # NoteTakingGrowth → ntg
tt-01a.mp3, tt-01b.mp3...                  # ThinkTank → tt
```

### プレフィックスの決め方

1. 動画ファイル名から2-3文字の短縮形を作る
2. 例：`remotion-guide` → `rg`、`note-taking-growth` → `ntg`
3. 音声・画像・コンポーネント内の参照を全て統一

### 出力ファイル

```
out/
├── [動画名].mp4          # 完成動画
├── [動画名].html         # 確認用HTML（ビデオ＋スクショ一覧）
└── screenshots/[動画名]/ # スクリーンショット（動画ごとにフォルダ分離）
```

**「-QA」などの接尾辞は付けない。シンプルに動画名のみ。**

## 🔴🔴🔴 エンディング廃止（2026年2月25日）

**黒背景+白文字のエンディングシーンは廃止。台本の最終読み上げシーンで動画を終了する。**

- **❌ 廃止**: renderBlackScene()、黒背景+白文字の別シーンを追加しない
- **✅ 正しい**: 全シーンが画像+音声+字幕で構成される。最後のシーンもrenderScene()で描画
- **⚠️ 冒頭タイトルコール禁止**: 台本のシーン1がそのまま動画の冒頭

**❌ 台本のクロージングに入れない表現**:
- 「チャンネル登録お願いします」等のYouTube的CTA
- 外部プラットフォーム誘導（note、ブログ、SNS等への「読んで」「見て」）
- ハッシュタグ行（#で始まる行）

## 🔴🔴🔴 SUBTITLESとSCENE_ORDERの完全一致チェック（2026年2月15日追加）

**SUBTITLESにはSCENE_ORDER全シーンのエントリが必須。欠落すると字幕が表示されない。**

### チェック方法（レンダリング前に必ず実行）

```typescript
// SCENE_ORDER の全IDがSUBTITLESに存在するか確認
const missing = SCENE_ORDER.filter(id => !(id in SUBTITLES));
if (missing.length > 0) {
  throw new Error(`SUBTITLES欠落: ${missing.join(', ')}`);
}
```

### よくあるバグパターン

**パターン1: TTS分割時の字幕ずれ**
台本の長いセリフをTTSで複数ファイルに分割した場合、字幕もそれに合わせて分割する必要がある。

```
❌ NG: 台本1行 → TTS3分割 → 字幕は元の1行のまま
台本: "20万GPU拡張、アルゴリズム改善で効率6倍、モード統合の最適化。"
TTS: gk-02b.mp3（GPU拡張）, gk-02c.mp3（アルゴリズム）, gk-02d.mp3（モード統合）
字幕: 02b だけに3行全部入れて 02c, 02d が未定義 → 字幕なし

✅ OK: TTS分割に合わせて字幕も分割
02b: "20万GPU規模の\nインフラ拡張"
02c: "アルゴリズム改善で\n効率6倍"
02d: "モード統合の最適化"
```

**パターン2: シーン番号の再割当てミス**
プレビュー(13シーン)→コンポーネント(15シーン)に変更した際、音声ファイル名はそのままなのに字幕だけ再割当て → 音声と字幕が不一致。

```
❌ 禁止: 音声ファイルの内容と異なる字幕を割り当てる
✅ 必須: 音声ファイルの実際の内容に合った字幕を割り当てる
```

**防止策**: コンポーネント作成時、SCENE_ORDERの全IDについて:
1. SUBTITLESにエントリが存在するか確認
2. 字幕テキストが音声内容と一致するか確認

## 🔴 速度変更時は全音声の完全再生成が必須（2026年2月10日追加）

**ボイス変更や倍速設定変更時は、対象prefixの全ファイルを削除して完全再生成する**

```bash
# 部分再生成NG → 速度が不統一になる
rm -f public/audio/[prefix]-*.mp3  # 全削除
npm run tts                         # 全件再生成
# → SCENE_FRAMES全更新 + Root.tsx durationInFrames更新
```

## 🔴🔴🔴 画像アスペクト比（デフォルト: 縦 9:16）

**全ての動画でデフォルトは 9:16（縦）。横動画の場合のみ明示的に 16:9 に変更。**

### 画像生成
- aspect_ratio: **"9:16"**（縦長）がデフォルト
- 横動画の場合のみ `"16:9"` に明示変更
- 16:9で生成して90度回転は禁止（切れる）
- **🔴 コンテンツ回転防止 v3（2026年2月12日更新）**:
  - アンチ回転プロンプトを**シーンプロンプトの最先頭**に配置
  - プロンプト構造: `[ANTI_ROTATION], [NO_TEXT], [STYLE], [シーン固有プロンプト]`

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

- **⚠️ 旧ルール廃止**: 以前はSTYLEに `portrait orientation vertical composition...` を入れていたが、全シーン同ポーズになるため現在はSTYLEに入れない。ANTI_ROTATIONだけで十分。

### 🔴🔴🔴 画像方向チェック — 2段階必須

#### 第1段階: check:orientation（画像生成直後・ブロッキング）

```bash
npm run check:orientation [prefix]
# → out/check-orientation-[prefix].html が生成される
# → http://localhost:8890/check-orientation-[prefix].html をユーザーに提示
```

1. チェックHTML生成
2. ユーザーに全画像のOK/NG判定を依頼
3. **黒背景・暗い背景の画像はOK扱い**（回転していない限り）
4. NG画像 → 削除 → `npm run image` → 再チェック
5. **全OKまでプレビューに進まない**

#### 第2段階: subtitle-review HTML（字幕レビュー時・ダブルチェック）

subtitle-reviewの「画像回転NG」（紫）ボタンで画像方向も同時確認。
画像回転NGが見つかった場合 → **STEP 1に戻って画像を再生成**（字幕修正では解決しない）。

**なぜ2段階か**: check:orientationで見逃した回転画像をsubtitle-reviewで最終キャッチするため。

### 字幕
- ShortsSubtitle コンポーネント使用
- lineHeight: **1.4**（1.8は広すぎ）

### 🔴 エンディング廃止（2026年2月25日）
**黒背景+白文字のエンディングシーンは廃止。台本の最終読み上げシーンで動画を終了する。**

## 絶対禁止

- **冒頭にタイトルコール（黒背景+白文字）シーンを入れる**（2026年2月10日追加）
- **エンディングと直前シーンで同じ内容を繰り返す**（2026年2月10日追加）
- 長い字幕（3行以上）
- 1シーンに複数文を入れる
- 同じ画像を複数シーンで使う
- KenBurnsImage, spring, FloatingParticles

## 発音チェックリスト

基本チェック:

- [ ] **長い文は適切に分割されているか？**（1シーン1文が基本）
- [ ] **句読点が入っているか？**（自然なポーズのため）
- [ ] **テスト音声で発音を確認したか？**（問題があればテキストを微調整）

## 🔴 レンダリング前チェックリスト（2026年2月25日更新）

- [ ] 🔴🔴🔴 **エンディング廃止: 黒背景+白文字シーンを追加していないか？**（全シーンが画像+音声+字幕）
- [ ] 🔴🔴🔴 **冒頭にタイトルコール（黒背景+白文字）シーンが入っていないか？**（絶対禁止）
- [ ] **YouTube的なCTAは含まれていないか？**（「チャンネル登録」「いいね」等は禁止）
- [ ] **外部プラットフォーム誘導は含まれていないか？**（「note記事を読んで」「ブログで詳しく」等は禁止）
- [ ] 🔴 **ハッシュタグ行（#で始まる行）が含まれていないか？**（禁止）
- [ ] 🔴🔴🔴 **Root.tsxのdurationInFramesとSCENE_FRAMES合計が一致しているか？**
- [ ] 🔴 **BGMが追加されているか？** `<Audio src={staticFile("bgm/bgm.mp3")} volume={0.06} loop />`

### Root.tsxフレーム数検証（必須）

```bash
# SCENE_FRAMESの合計を確認
node -e "const f={...}; console.log(Object.values(f).reduce((a,b)=>a+b,0));"
# この値とRoot.tsxのdurationInFramesが一致すること
```

## チェックリスト

- [ ] 1文 = 1シーン = 1画像 = 1MP3 か
- [ ] 字幕は1-3行以内か（20文字/行目安）
- [ ] 字幕の改行位置は意味の区切りか（単語途中で切れていないか）
- [ ] ⚠️ 改行ありの字幕はテンプレートリテラル `{` ` `}` を使っているか
- [ ] 各シーンの画像は視覚的に異なるか
- [ ] 画像はユーザー選択のスタイルで統一されているか
- [ ] ファイル名にプレフィックス付いているか（衝突防止）
- [ ] 発音確認されているか
- [ ] ⚠️ 音声チェックHTML生成したか（out/audio-check-[prefix].html）
- [ ] ⚠️ 連続再生で全音声の発音確認したか
- [ ] QA HTMLにスクショ一覧があるか
- [ ] ⚠️ 確認HTMLにダウンロードボタンがあるか
- [ ] ⚠️ 確認HTMLにSEOタイトルコピーボタンがあるか
- [ ] 🔴 **冒頭にタイトルコール（黒背景シーン）がないか？**（禁止）
- [ ] 🔴 **エンディング廃止: 黒背景+白文字シーンを追加していないか？**（全シーンが画像+音声+字幕）
- [ ] 🔴 **完成動画HTMLにscriptName（台本ファイル名）が設定されているか？**
