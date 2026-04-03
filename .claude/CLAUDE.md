# Remotion Skills プロジェクト

ClaudeCode × React による AI動画完全制作システム

## 🔴 .claude 配布前提（常に意識）

**`.claude` フォルダだけを渡せば、受け取った人が同じ動画制作挙動を再現できる設計。**
開発・メンテナンス時は常にこの前提を意識すること。

- **リソース同梱**: BGM・スタイルサンプル画像・HTMLテンプレートは全て `.claude/` 内に格納
- **デフォルトBGM**: `.claude/resources/bgm/default-bgm.mp3`（ジャズ・ループ素材）→ 初回セットアップ時に `public/bgm/bgm.mp3` へ自動コピー
- **デフォルトボイス**: `.env.example` にフリーモデルID 3つ設定済み（APIキーのみ取得すれば即使用可能）
- **🔴 個人ボイスIDは `.claude/` に書かない** → `skills-demo/.env` のみ（`.claude/` は全てZIP配布される）
- **外部参照禁止**: `.claude/` 外のリソースへの固定パス依存を避ける
- **🔴 settings.json**: `defaultMode` は必ず有効値（`default`/`acceptEdits`/`plan`/`dontAsk`/`bypassPermissions`/`auto`）。`"ask"` は無効値でClaude Code起動エラーになる
- **詳細**: `.claude/rules/self-contained.md` 参照

## 🔴🔴🔴 初回自動セットアップ（skills-demo/ がない場合）

**`skills-demo/` フォルダが存在しない場合、以下を自動実行する。ユーザーに「セットアップしますか？」と聞かず即座に実行。**

```bash
# 1. セットアップスクリプトを実行
bash .claude/setup.sh

# 2. APIキーを対話的に設定（setup.sh完了後）
#    skills-demo/.env を開いて以下を順番に聞く:
#    ① Fish Audio APIキー → FISH_AUDIO_API_KEY
#    ② fal.ai APIキー → FAL_KEY
#    ③ Fish Audio 声モデルID（オプション）→ FISH_AUDIO_REFERENCE_ID
```

**scaffold内容**: `.claude/scaffold/` にRemotionプロジェクトの骨格が同梱されている。
- package.json, tsconfig.json, remotion.config.ts
- src/components/ （SimpleFadeIn, CenterSubtitle, ShortsSubtitle, MovieSubtitle）
- scripts/ （generate-tts.ts, generate-image.ts, validate-audio-frames.ts 等）
- npm install 自動実行

**前提条件**: Node.js 18+, npm, ffmpeg

## 作業ディレクトリ

```bash
cd skills-demo
```

## 動画作成依頼時

**「動画作って」「台本で動画」「マンガで」と言われたら `simple-manga-video` エージェントを使用**

### 🔴🔴🔴 複数動画の同時制作ルール

**複数の台本が同時に渡された場合、worktreeエージェントはSTEP 1（素材生成）のみ並列実行。STEP 2以降のユーザー確認は親エージェントが1本ずつ順番に実施する。**

```
Phase 1: 素材生成（並列OK・worktreeエージェント）
  → TTS音声 + 画像生成のみ

Phase 2: ユーザー確認 + レンダリング（1本ずつ・親エージェント）
  → STEP 2 プレビュー → STEP 3 字幕レビュー → STEP 4 レンダリング → 完成HTML

❌ 禁止: worktreeエージェントがSTEP 2以降を自律実行
```

**詳細**: `.claude/rules/parallel-production.md` 参照

## マンガ動画ルール（最重要）

1. **1シーン = 1画像**（使い回し禁止）
2. **字幕コンポーネント選択**: MovieSubtitle（下部中央）/ CenterSubtitle（上下中央）/ ShortsSubtitle（上部8%）
   - **デフォルト**: 縦動画=CenterSubtitle / 横動画=MovieSubtitle
   - **ユーザー指定**: 「字幕上部に」「字幕は上に」等の指示があればShortsSubtitle（top:8%）に変更
   - **スタイル別例外**: `.claude/rules/style-tuning.md` の字幕位置マップ参照
3. **🔴 読み文字（TTS）と字幕（テロップ）は別テキスト**
   - **読み文字**: 完全な文章（句読点あり・自然な話し言葉）→ TTS音声生成用
   - **字幕テロップ**: 読み文字の短縮版（キーワード中心・句読点なし）→ 画面表示用
4. **🔴 画像スタイルは毎回選択**（スタイルカタログから選ぶ / 台本ごとに異なるスタイル推奨）
5. **TTS: Fish Audio使用**（漢字混じりテキストをそのまま渡す）
6. **句読点の扱い**:
   - **読み文字**: 句読点を残す（AIが文構造を理解し自然なイントネーションになる）
   - **字幕テロップ**: 句読点（、。）を全て削除（スペース置換も不要）
7. **完成動画HTML必須要素**:
   - タイトルセクション（動画タイトル + サブタイトル）
   - ダウンロードボタン（ファイル名付き）
   - **SEOタイトル5パターン**（クリックでコピー）
   - セクション別サムネイル（各ページの代表画像 + クリックでジャンプ）

### 🔴🔴🔴 読み文字と字幕テロップの違い（最重要）

**読み文字（ナレーション / TTS用テキスト）** = `generate-tts.ts` の `lines`:
- **完全な文章**（自然な話し言葉）
- 句読点（、。）を残す（AIが文構造を理解し自然なイントネーションになる）
- **🔴 感情タグ禁止**: `(friendly)` `(break)` `(determined)` 等のタグはFish Audioがそのまま読み上げるため一切入れない
- TTS音声生成に使用

**字幕テロップ** = コンポーネントの `SUBTITLES`:
- **読み文字の短縮版**（キーワード中心の短文）
- 句読点（、。）を全て削除（スペース置換も不要）
- フィラー（「たとえば」「でもこれ」「しかも」等）を削除
- 視聴者が瞬時に読める長さに凝縮
- 実際に動画に表示されるテキスト

**短縮ルール**:
```
読み文字: 「たとえば工場の機械が、突然壊れる。」
字幕テロップ: 「工場の機械が突然故障」

読み文字: 「修理に何日もかかって、生産ラインが止まる。」
字幕テロップ: 「生産ラインが停止」

読み文字: 「もっと身近な例だと、自動車メーカーが衝突実験をデジタルでやってる。」
字幕テロップ: 「自動車メーカーが\n衝突実験をデジタル化」
```

**❌ 禁止**: 読み文字をそのまま字幕にする（句読点だけ消すのはNG）
**✅ 正しい**: 読み文字の核心部分だけ残して短縮テロップにする

## 音声設定

- **デフォルトBGM**: `.claude/resources/bgm/default-bgm.mp3`（ジャズ・ループ素材・フェードクロス不要）→ 初回セットアップ時に `public/bgm/bgm.mp3` へ自動コピー
- BGM: volume=0.06（≈ -25dB）, loop（ループ素材のためフェードイン/アウト不要）
- TTS: volume=2.2
- **音声の倍速変換はボイスにより異なる**（RemotionではplaybackRate使用禁止）
  - メインボイス（FISH_AUDIO_REFERENCE_ID）: **デフォルト1.0倍（変換なし）**
  - サブボイス（FISH_AUDIO_VOICE_SUB）: **デフォルト1.4倍速に事前変換**
  - ※速度設定は `skills-demo/.env` の `MAIN_VOICE_SPEED` / `SUB_VOICE_SPEED` で変更可能

### 🔴🔴🔴 最重要: Remotionの音声パス

```
⚠️ Remotionは public/audio から音声を読む
   out/audio を変換しても効果なし！
```

**staticFile()の参照先**: `public/` ディレクトリ

### 🔴 音声処理ワークフロー

**RemotionのplaybackRate問題を回避するため、音声は事前にffmpegで変換（ボイスによる）**

```bash
# 1. TTS生成（public/audioに保存）
npm run tts

# 2. 倍速変換（ボイスにより異なる）
# メインボイス: 変換なし（デフォルト1.0倍）
# サブボイス: 1.4倍速に変換（デフォルト）
for file in public/audio/[prefix]-*.mp3; do
  ffmpeg -y -i "$file" -filter:a "atempo=1.4" "/tmp/temp.mp3" && mv "/tmp/temp.mp3" "$file"
done

# 3. 検証（public/audio基準）
npm run validate:audio src/compositions/[Component].tsx

# 4. コンポーネント作成（playbackRate使用禁止）
```

**重要**: Remotionの`<Audio playbackRate={1.4}>`は使用禁止！音声が途切れる原因になる。

**注意**: generate-tts.ts はジェットカット+ボイス別速度変換+フレーム計算を内蔵。別途 `npm run audio:speed` は不要（二重変換の原因）。

### 🔴 二重変換防止

**部分再生成時は対象ファイルのみ変換。全ファイル一括変換は二重変換の原因。**
**変換後は必ずpublic/audioとout/audioの長さを照合して二重変換がないか確認。**

### 🔴 速度変更時は全音声の完全再生成が必須

**ボイス変更や倍速設定変更時は、部分再生成NG。全ファイル削除→全件再生成が必須。**

```bash
rm -f public/audio/[prefix]-*.mp3  # 全削除
npm run tts                         # 全件再生成（ジェットカット+速度変換+フレーム計算内蔵）
# → SCENE_FRAMESを全更新 + Root.tsx durationInFramesを合計に一致させる
```

**理由**: generate-tts.tsは`fs.existsSync`で既存ファイルをスキップするため、削除しないと旧速度のまま残る

### フレーム数計算（事前変換済み音声の場合）

**変換後の音声長に基づいて計算**:
```
フレーム数 = Math.ceil(変換後の音声秒数 * 30) + 5
```

**例**: 変換後2.13秒の音声
```
Math.ceil(2.13 * 30) + 5 = Math.ceil(63.9) + 5 = 69フレーム
```

**変換スクリプトが自動で計算**: `npm run tts`実行時にSCENE_FRAMES設定値を出力

### 🔴 レンダリング前の必須検証

**音声途切れ問題を事前に検出するため、レンダリング前に必ず検証を実行**

```bash
npm run validate:audio src/compositions/[コンポーネント名].tsx
```

**検証スクリプト**: `scripts/validate-audio-frames.ts`

**ステータス判定**:
| マージン | ステータス | アクション |
|---------|-----------|-----------|
| < 0 | ❌ エラー | レンダリング中止、フレーム数を増やす |
| 0〜4 | ⚠️ 警告 | フレーム数を増やすことを推奨 |
| ≥ 5 | ✅ OK | レンダリング実行可能 |

## 画像生成設定（fal.ai経由）

### API設定

**プロバイダー**: fal.ai（2026年2月1日より）
**モデル**: `fal-ai/gemini-3-pro-image-preview`
**解像度**: 2K
**アスペクト比**: 9:16（縦動画がデフォルト）/ 横動画の場合のみ 16:9 に変更

### 環境変数

```bash
FAL_KEY=your_fal_api_key_here
```

### APIキーの取得方法

1. **https://fal.ai/dashboard/keys** にアクセス
2. **「Add Key」**をクリック
3. キー名を入力（例: "remotion-video"）
4. スコープ: **API**（推奨）
5. **「Create Key」**をクリック
6. 生成されたAPIキーをコピー（⚠️ 一度しか表示されない）

### パッケージのインストール

```bash
npm install --save @fal-ai/client
```

### 画像生成スクリプト

**場所**: `scripts/generate-image.ts`

**使用方法**:
```bash
npm run image
```

**設定例**:
```typescript
import { fal } from "@fal-ai/client";

fal.config({
  credentials: process.env.FAL_KEY,
});

const result = await fal.subscribe("fal-ai/gemini-3-pro-image-preview", {
  input: {
    prompt: "your prompt here",
    aspect_ratio: "9:16",  // 🔴 デフォルトは縦（横動画の場合のみ "16:9"）
    resolution: "2K",
    num_images: 1,
    output_format: "png",
  },
});
```

### Gemini 3 Pro Image Preview仕様

| パラメーター | 説明 | デフォルト | 選択肢 |
|------------|------|----------|--------|
| prompt | 画像生成プロンプト | - | - |
| aspect_ratio | アスペクト比 | 1:1 | 21:9, 16:9, 3:2, 4:3, 5:4, 1:1, 4:5, 3:4, 2:3, 9:16 |
| resolution | 解像度 | 1K | 1K, 2K, 4K |
| num_images | 生成枚数 | 1 | 1〜 |
| output_format | 出力形式 | png | jpeg, png, webp |

### コスト

- 基本: $0.15/image から
- 解像度により変動

### ⚠️ APIエラー時の対応

**Forbiddenエラーが出たら即座にチャージを促す**

```
エラー例: "User is locked. Reason: Exhausted balance."
→ 「fal.aiの残高が尽きています。https://fal.ai/dashboard/billing でチャージしてください」
```

**よくあるエラーと対応**:
| エラー | 原因 | 対応 |
|--------|------|------|
| Forbidden / Exhausted balance | 残高切れ | チャージを促す |
| Rate limit | 連続リクエスト | 数秒待って再試行 |
| Invalid API key | キー無効 | キーを再発行 |

### 🔴 アスペクト比ルール（デフォルト: 縦 9:16）

**全ての画像生成はデフォルトで 9:16（縦）。横動画の場合のみ明示的に 16:9 に変更。**

| 項目 | 縦動画（デフォルト） | 横動画 |
|------|------------------|--------|
| aspect_ratio | **9:16** | 16:9（明示指定時のみ） |
| 解像度 | 2K | 2K |
| プロンプト追記 | `portrait orientation vertical composition` | - |

**⚠️ 16:9で生成して90度回転はNG** - 画像が切れるため必ず9:16で再生成

### 参考リンク

- [fal.ai Dashboard](https://fal.ai/dashboard)
- [Gemini 3 Pro Image Preview API](https://fal.ai/models/fal-ai/gemini-3-pro-image-preview)
- [fal.ai Documentation](https://docs.fal.ai/)

## TTS音声生成: Fish Audio

### 環境変数

**🔴 `.env` の場所: `skills-demo/.env`**（プロジェクトルートではない）

```bash
# --- Fish Audio TTS ---
FISH_AUDIO_API_KEY=your_api_key
FISH_AUDIO_MODEL=s1
FISH_AUDIO_REFERENCE_ID=your_reference_id       # メインボイス
FISH_AUDIO_VOICE_SUB=your_sub_voice_id           # サブボイス（オプション）
MAIN_VOICE_SPEED=1.0                             # メインボイス速度（デフォルト1.0）
SUB_VOICE_SPEED=1.4                              # サブボイス速度（デフォルト1.4）

# --- fal.ai 画像生成 ---
FAL_KEY=your_fal_api_key
```

### 最重要ルール

**漢字混じりテキストをそのまま渡す（平仮名変換は不要）**

```typescript
// ✅ OK
{ id: "js-01a", text: "35歳以上の人、聞いてほしい。AI時代において、あなたは「弱者」です。" }

// ❌ NG（平仮名変換は不要）
{ id: "js-01a", text: "35さいいじょうのひと、きいてほしい。" }
```

### 参考リンク

- [Fish Audio](https://fish.audio/ja/)
- [Fish Audio API](https://docs.fish.audio/api-reference/endpoint/openapi-v1/text-to-speech)
- [APIキー管理](https://fish.audio/ja/app/api-keys/)

## 制作フロー（4ステップ方式 — 各ステップでHTMLを開いてユーザー確認）

**🔴🔴🔴 STEPスキップ絶対禁止**: 「テスト」「短い動画」等どんな理由でも省略しない。
**🔴 初回セットアップ**: STEP 1の前に `skills-demo/.env` の存在を確認。未セットアップなら**対話的にAPIキーを1つずつ聞いて`skills-demo/.env`を自動生成**する（エラー表示ではなく対話で案内）。聞く順: ① Fish Audio APIキー → ② Fish Audio 声モデルID → ③ fal.ai APIキー。詳細はAGENT.md参照。

```
STEP 0: 💰 動画尺の確認 + コスト概算（素材生成前に必ず実行）
  → 「何秒くらいの動画にしますか？」と聞く
  → シーン数とAPIコスト概算を提示（30秒≒$1〜2 / 60秒≒$2〜3 / 90秒≒$3〜4 / 180秒≒$4〜7）
  → ※目安です。リテイクで増える場合あり
  → ユーザーのGOが出たらSTEP 1へ

STEP 1: 🎨 スタイル選択 + 素材生成
  📄 HTML確認①: .claude/resources/style-catalog.html（30種スタイルから選択）
  1. 🔴 スタイルカタログHTMLを開いてユーザーにスタイルを選んでもらう
     **⚠️ スタイル事前指定時のスキップ可**:
     ユーザーが「全部実写で」「#27で」等スタイルを事前指定した場合、
     カタログHTML確認をスキップして指定スタイルで直接進んでよい。
     複数本同時指定（例: 「3本とも実写で」）もOK。
  2. 台本読み込み → TTSテキストと字幕を分離（漢字混じりのまま）
  3. npm run tts（Fish Audio・ジェットカット・速度変換内蔵）
  4. npm run image（選択したスタイルで全シーン生成・3定数体制）
  5. 🔴【ショート動画のみ】npm run check:orientation [prefix]
     → check-orientation HTML → 全画像OK確認 → NG画像は再生成
  → STEP 2へ進む

STEP 2: 👀 レンダリング前確認
  📄 HTML確認②: out/CNT-XXXXX-STEP-02-preview-[動画名].html
  6. プレビューHTML生成（画像+音声+読み文字+字幕+速度選択+OK/NG）
  7. ユーザーにプレビューURLを開いて確認してもらう
     → 修正指摘あり → STEP 2.5へ
     → OKならSTEP 3へ進む

STEP 2.5: 🔧 修正したものだけ確認（修正があった場合のみ）
  📄 HTML確認③: out/CNT-XXXXX-STEP-02.5-fix-check-[動画名].html
  8. 指摘箇所のTTSテキスト修正 → 該当MP3を再生成
  9. 🔴 fix-check HTML生成（修正前/後のdiff + 音声再生 + OK/NG）
  10. ユーザーにfix-check HTMLを開いて確認してもらう
     → OKならSTEP 3へ / NGなら8に戻る
  ※ 「リロードして確認」は禁止。必ずfix-check HTMLを出す

STEP 3: 📝 字幕レビュー（レンダリング前必須）
  📄 HTML確認④: out/CNT-XXXXX-STEP-03-subtitle-review-[動画名].html
  11. コンポーネント作成
  12. 🔴🔴🔴 subtitle-review HTML生成 → ユーザー確認（スキップ絶対禁止）
  13. validate:audio
  → 全てOKならSTEP 4へ

STEP 4: 🎬 レンダリング + 完成動画
  📄 HTML確認⑤: out/CNT-XXXXX-STEP-04-[動画名].html（完成動画）
  14. npx remotion render（STEP 3がOKの場合のみ）
  15. 完成動画HTML生成（タイトル、ダウンロード、SEOタイトル5案、サムネイル一覧）
  16. ユーザーに完成動画HTMLを開いて確認してもらう
     → 修正あり → STEP 2.5の手順で修正 → 再レンダリング
  17. video-index.jsonに登録 + npm run video-list
```

**各ステップの確認HTML一覧（CNT通し番号+STEP付き）**:
| STEP | 確認HTML | 内容 |
|------|---------|------|
| 1 | `.claude/resources/style-catalog.html` | 30種のスタイルから選択（共通・CNT不要） |
| 1 | `out/CNT-XXXXX-STEP-01-check-orientation-[動画名].html` | 【ショート動画のみ】画像方向チェック |
| 2 | `out/CNT-XXXXX-STEP-02-preview-[動画名].html` | 画像+音声+字幕のレンダリング前チェック |
| 2.5 | `out/CNT-XXXXX-STEP-02.5-fix-check-[動画名].html` | 修正したものだけの差分チェック |
| 3 | `out/CNT-XXXXX-STEP-03-subtitle-review-[動画名].html` | 字幕位置・改行の全シーン確認（レンダリング前必須） |
| 4 | `out/CNT-XXXXX-STEP-04-[動画名].html` | レンダリング後の完成動画チェック |

**🔴 CNT通し番号**: 台本ファイル名の先頭（例: `CNT-00877`）を全HTMLに付与
**詳細**: `.claude/rules/html-naming.md` 参照

**⚠️ ショート動画の画像方向チェック（STEP 1内）をスキップしてプレビューに進むのは絶対禁止**
**🔴🔴🔴 字幕レビューHTML（STEP 3）をスキップしてSTEP 4（レンダリング）に進むのは絶対禁止**
**⚠️ validate:audioで❌エラーが出たら、フレーム数を修正してから再検証**
**🔴 画像再生成後に既存MP4がある場合、再レンダリング必須（古い画像のまま残る）**

## SEOタイトル提案ルール

**スキル**: `seo-title`

動画タイトルの最適化時は**必ず5案**提案し、**HTMLに全パターンを表示する**:

| パターン | 特徴 | バッジ色 |
|---------|------|---------|
| 数字×キーワード | 具体的な数値でインパクト | #f093fb |
| 問題提起×解決 | ユニークな特徴を強調 | #667eea |
| 完全ガイド | 網羅的な内容をアピール | #4facfe |
| インパクト | 爆発的成長や変化を強調 | #f5576c |
| トレンド×驚き | 話題性と興味喚起 | #764ba2 |

**実装ルール**:
- 完成動画HTMLにSEOタイトル5パターンを表示
- 各タイトルはクリックでコピー可能
- バッジでパターン名を表示

**詳細**: `.claude/skills/seo-title/SKILL.md` 参照

### プレビューHTMLの機能

- **🔴 読み文字（TTS・青背景）と字幕（オレンジ背景）の両方を必ず表示**
- **全シーンを一覧表示**（画像+音声+テキスト2行）
- **連続再生ボタン** + **速度選択**（1x / 1.5x / 2x）
- **OK/NGボタン**（各シーンの品質チェック）
- **読み文字と字幕の違いが一目でわかること**（読み=句読点あり / 字幕=句読点→スペース）

### 修正フロー（STEP 2.5）

1. プレビューHTMLで問題を発見（STEP 2）
2. エージェントに修正内容を伝える
3. 読み文字/字幕を修正
4. 該当シーンの音声を再生成（ジェットカット適用）
5. **🔴 fix-check HTML生成（修正分のみ表示）** ← `out/fix-check-[動画名].html`
6. **🔴 fix-check HTMLを開いてユーザーに確認してもらう**
7. OKならSTEP 3へ / NGなら3に戻る

**❌ 禁止**: 修正後に「リロードして確認」と伝えるだけ（fix-check HTML必須）

## 動画管理システム

### 通し番号（VID-XXX形式）

全ての完成動画に通し番号を付与して管理。

**インデックスファイル**: `skills-demo/video-index.json`

```json
{
  "id": "VID-015",
  "name": "claude-mem",
  "title": "Claude-Mem完全解説",
  "script": "CNT-00777_17_....md",
  "mp4": "claude-mem.mp4",
  "html": "claude-mem.html",
  "status": "completed"
}
```

### 動画一覧HTML

```bash
npm run video-list
```

**出力**: `out/video-list.html`
**URL**: http://localhost:8890/video-list.html

1ページ20件のページング機能付き。

### 分離されたルールファイル

詳細なルールは `.claude/rules/` に分離:

| ファイル | 内容 |
|---------|------|
| `audio-processing.md` | 音声処理ガイドライン |
| `image-generation.md` | 画像生成ガイドライン |
| `subtitle-formatting.md` | 字幕フォーマットルール |
| `video-html.md` | 完成動画HTML必須要素 |
| `shorts-video.md` | ショート動画（縦動画 9:16）ルール |
| `component-api.md` | 🔴 コンポーネントAPI正確な使い方（SimpleFadeIn等） |
| `html-open.md` | 🔴 HTML自動オープンルール（`open`コマンド必須） |

### HTMLテンプレート

`.claude/templates/` にデータ駆動型HTMLテンプレートを格納。CSS/JSは固定、`DATA`ブロックのみ動画ごとに書き換える。

| テンプレート | 用途 | ファイル |
|------------|------|---------|
| preview | レンダリング前プレビュー | `.claude/templates/preview.html` |
| subtitle-review | 字幕レビュー（視覚プレビュー+NGボタン） | `.claude/templates/subtitle-review.html` |
| fix-check | 修正差分チェック | `.claude/templates/fix-check.html` |
| completion | 完成動画HTML（白背景・シンプル） | `.claude/templates/completion.html` |

**🔴 completionテンプレート: 白背景・ミニマルデザイン（2026年2月26日標準化）**
毎回このテンプレートを使用する。詳細は `.claude/rules/video-html.md` 参照。

### サブエージェント

`.claude/agents/` に専用エージェント:

| エージェント | トリガーワード | 用途 |
|-------------|---------------|------|
| `audio-quality-reviewer` | - | 音声品質検証 |
| `image-consistency-checker` | - | 画像一貫性チェック |
| `video-numbering` | - | 通し番号管理 |
| `video-list-viewer` | 「動画一覧」「video list」「作った動画」 | 動画一覧HTMLを開く |

## 確認方法（重要: localhostで開く）

**必ずlocalhostサーバー経由で開く**（ダウンロードボタンが正常に動作するため）

### 方法1: 専用スクリプト使用（推奨）

```bash
./scripts/open-video.sh [動画名]
# 例: ./scripts/open-video.sh moltbook
```

### 方法2: 手動起動

```bash
cd out && npx serve -l 8890 &
open http://localhost:8890/[動画名].html
```

**重要ルール**:
- **MP4ファイルは直接開かない** - 必ずHTML経由で確認
- **file://は使わない** - localhost経由で開く
- **ファイル名に接尾辞は付けない** - `-QA`などは不要

### 完成動画HTML必須要素（ルール）

完成動画のHTMLファイルには以下の要素が**必須**:

1. **タイトルセクション**
   - 動画タイトル（大きく目立つように、ID付き: `id="videoTitle"`）
   - **タイトルコピーボタン** ← 必須！
   - サブタイトル（補足説明）
   - **🔴 台本ファイル名**（参照元mdファイル名を小さく表示）← DATA.scriptName
   - バッジ（スタイル、尺、シーン数、ファイルサイズ）

2. **ダウンロードボタン**
   - 目立つ配置（動画プレイヤーの上）
   - ファイル名を指定（例: `download="動画タイトル.mp4"`）
   - ファイルサイズを表示
   - **localhost経由でのみ動作** - file://では動かない

3. **セクション別サムネイル（クリックでジャンプ）**
   - 各ページ（セクション）の代表画像を表示
   - **クリックで該当箇所にジャンプ**（frame/30で秒数計算）
   - セクション名とタイムスタンプを明記
   - 実装: `onclick="jumpTo(frame)"`

4. **動画情報セクション**
   - 総尺、シーン数、スタイル、解像度
   - 概要説明
   - 制作技術スタック

**例**: `out/moltbook.html` 参照

**タイトルコピー機能の実装例**:
```html
<h1 id="videoTitle">🎮 動画タイトル</h1>
<button onclick="copyTitle()">📋 タイトルをコピー</button>

<script>
function copyTitle() {
  const title = document.getElementById('videoTitle').textContent;
  navigator.clipboard.writeText(title).then(() => {
    // 成功時の処理
  });
}
</script>
```

**動画プレイヤーの設定**:
```html
<!-- ❌ 自動再生しない -->
<!-- 🔴 縦動画は class="portrait" で幅制限 -->
<video controls id="mainVideo" class="portrait">
  <source src="video.mp4" type="video/mp4">
</video>

<!-- ⚠️ autoplay属性は使わない -->
```

**🔴 縦動画のプレイヤーサイズ**: `max-width: 360px; margin: 0 auto;`（画面いっぱいに広がらない）

**レイアウト順序**:
1. タイトルセクション
2. ダウンロードボタン
3. SEOタイトル5パターン
4. 動画プレイヤー + 再生速度コントロール
5. セクション別サムネイル（クリックでジャンプ）
6. 動画情報
7. 制作技術

**セクションジャンプの実装例**:
```html
<div class="thumbnails-grid">
  <div class="thumbnail-item" onclick="jumpTo(0)">
    <img class="thumbnail-img" src="./images/scene-01.png" alt="オープニング">
    <div class="thumbnail-info">
      <div class="thumbnail-title">オープニング</div>
      <div class="thumbnail-time">0:00</div>
    </div>
  </div>
  <!-- 他のシーンも同様 -->
</div>

<script>
function jumpTo(frame) {
  const video = document.getElementById('video');
  const time = frame / 30; // 30fps
  video.currentTime = time;
  video.play();
}
</script>
```

**タイムスタンプ計算**: `START[シーンID] / 30`秒（30fps基準）

## よくある修正例

### 字幕の修正
```
誤: 「ふれんどりーは癒やすべき」（意味不明）
正: 「フレンドリーは絶対やめたほうがいい」（正しい内容）
```

### 発音がおかしい場合の対処法
1. 句読点を追加して文の区切りを明確にする
2. 長い文は分割する
3. 問題が続く場合はテキストを微調整
4. **🔴 多義読み漢字はひらがな化**（例: 正しく→ただしく、生→なま/ありのまま）
   - 詳細: `.claude/rules/pronunciation-patterns.md` の誤読リスク漢字一覧を参照

### 🔴🔴🔴 SimpleFadeInの正しい使い方（事故履歴あり）

**SimpleFadeInは自己完結型コンポーネント。childrenは受け取らない。`image` propにファイル名を渡す。**

```typescript
// ✅ 正しい
<SimpleFadeIn image={`${PREFIX}-${key}.png`} />

// ❌ 絶対NG: childrenとして画像を渡す → image=undefined → 全フレーム真っ黒
<SimpleFadeIn>
  <AbsoluteFill><img src={...} /></AbsoluteFill>
</SimpleFadeIn>
```

**事故（2回再発）**:
- 2026-03-01: MemoryGuide.tsxでchildren wrapper使用 → 719回の404エラー → 動画全体が真っ黒（5MB）
- 2026-03-05: NanoBanana2.tsx（CNT-00953）で同じバグ再発 → concurrency=4/1両方で失敗 → image prop修正で解決（39.2MB）
**→ コンポーネント作成時に必ず `.claude/rules/component-api.md` を参照すること**

### 🔴🔴🔴 Remotionレンダリングのエントリポイント

**エントリポイントは `src/index.ts`（`registerRoot`が呼ばれるファイル）**

```bash
# ✅ 正しい
npx remotion render src/index.ts [CompositionId] out/[output].mp4

# ❌ 間違い: Root.tsxはregisterRootを含まない
npx remotion render src/Root.tsx [CompositionId] out/[output].mp4
```

### 🔴 レンダリング後のファイルサイズチェック

**動画が真っ黒（画像未読み込み）の場合、ファイルサイズが極端に小さくなる。**

| 状態 | 縦動画100秒の目安 |
|------|--------------------|
| 正常（画像あり） | 20〜40 MB |
| 異常（画像なし・黒画面） | 3〜7 MB |

```bash
# レンダリング後チェック
ls -lh out/[動画名].mp4
# 10MB以下なら画像が映っていない可能性大 → フレーム抽出で目視確認
ffmpeg -i out/[動画名].mp4 -vf "select=eq(n\,100)" -vsync vfr /tmp/check.png && open /tmp/check.png
```

### 🔴🔴🔴 Root.tsxのdurationInFrames不一致問題

**Root.tsxのdurationInFramesとSCENE_FRAMESの合計が一致しないと、最後が真っ黒になる**

```typescript
// ❌ 問題: Root.tsxのフレーム数が実際より多い
// Root.tsx: durationInFrames={2877}
// 実際のSCENE_FRAMES合計: 2823
// → 最後54フレームが真っ黒（エンディングの白文字が見えない）

// ✅ 正しい: フレーム数を一致させる
// 1. SCENE_FRAMESの合計を計算
// 2. Root.tsxのdurationInFramesを同じ値に設定
```

**必須チェック（レンダリング前）**:
```bash
# SCENE_FRAMESの合計を計算
node -e "
const SCENE_FRAMES = { /* コンポーネントからコピー */ };
const total = Object.values(SCENE_FRAMES).reduce((a, b) => a + b, 0);
console.log('Total frames:', total);
"

# Root.tsxのdurationInFramesと比較
grep 'durationInFrames' src/Root.tsx | grep [コンポーネント名]
```

### 🔴 Object.keys()の順序問題

**JavaScriptのObject.keys()は数値キーを文字列キーより先にソートする**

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
const SCENE_ORDER = ["01a", "01b", ..., "02", ..., "14"];
SCENE_ORDER.forEach((key) => { ... });  // ← Object.keys()ではなく配列を使う
```

### 🔴🔴🔴 SUBTITLESの完全性チェック（レンダリング前必須）

**SUBTITLESにはSCENE_ORDER全シーンのエントリが必須。欠落すると字幕が表示されない。**

```typescript
// チェック: SCENE_ORDER全IDがSUBTITLESに存在するか
const missing = SCENE_ORDER.filter(id => !(id in SUBTITLES));
if (missing.length > 0) throw new Error(`SUBTITLES欠落: ${missing.join(', ')}`);
```

**よくあるバグ**: TTS分割でシーン数が増えた時にSUBTITLESの追加を忘れる、またはシーン番号の再割当てで音声と字幕がずれる。

### 🔴🔴🔴 エンディング廃止（2026年2月25日）

**黒背景+白文字のエンディングシーンは廃止。台本の最終読み上げシーンで動画を終了する。**

- **❌ 廃止**: 黒背景+白文字の別シーンを追加しない
- **✅ 正しい**: 台本のクロージング（最後のナレーション）がそのまま動画の最後になる
- **⚠️ 冒頭タイトルコール禁止**: 台本のシーン1がそのまま動画の冒頭になる

**❌ 台本のクロージングに入れない表現**:
- 「チャンネル登録お願いします」
- 「いいね・コメントお願いします」
- 「高評価よろしく」
- その他YouTube的なCTA（Call To Action）
- ハッシュタグ行（#で始まる行）

### 🔴 字幕の改行ルール

**単語の途中で改行しない**

#### 横動画（MovieSubtitle / 1920x1080）
**改行位置の目安**: 1行20〜25文字、助詞の前後で区切る、括弧内は分割しない

#### 🔴🔴🔴 縦動画（ShortsSubtitle / 1080x1920）
**1行最大約13全角文字。14文字以上の字幕には必ず明示的\nを入れる。**

**🔴 行幅バランスはビジュアル幅(VW)で計算する（文字数NG）**:
- **半角(ASCII/数字/スペース) = 0.5 VW、全角 = 1.0 VW**
- 各行のVW差が±3.0以内になるよう改行
- 1:2以上の行幅比は禁止
- 1文字だけの行は禁止（「る」だけ等）
- カタカナ複合語の途中で切らない
- **subtitle-review HTML**でユーザーに確認必須

```typescript
// ❌ NG: VW不均一（文字数では差3だがVW差3.5 — 半角スペースのせい）
"こんにちは 今日は\nちょっとヤバい話をします"  // VW: 8.5 vs 12

// ✅ OK: VW均等
"こんにちは 今日はちょっと\nヤバい話をします"  // VW: 10.5 vs 8
```

**詳細**: `.claude/rules/subtitle-formatting.md` 参照

## 画像生成のベストプラクティス

### ⚠️ 画像重複チェック

**APIエラー時に同じ画像が複数シーンに使われる問題への対策**

画像生成後、必ずMD5ハッシュで重複チェック:
```bash
md5 public/generated/*.png | awk '{print $4, $2}' | sort
```

**同じハッシュの画像が複数ある場合**:
1. 重複している画像を削除
2. `npm run image`で再生成
3. 再度ハッシュをチェック
4. 全て一意であることを確認後、out/imagesにコピー

### ⚠️ 最重要: スタイル選択ルール

**🔴 スタイルは毎回カタログから選択（デフォルト固定なし）**
**⚠️ ユーザーが事前にスタイルを指定済み（「全部実写で」「#27で」等）の場合はカタログ確認スキップ可**

```bash
npm run style-samples  # 30種サンプル生成（5並行・初回のみ）
# → .claude/resources/style-catalog.html で確認・番号で選択
```

**台本ごとに異なるスタイルを推奨。ユーザーが指定していない場合は必ず聞く。**
**ユーザーが事前に一括指定（例: 「3本とも実写で」「全部#27」）した場合はカタログ確認をスキップしてよい。**
**スタイル定義**: `.claude/resources/style-catalog.md`（30種・日本カルチャー特化）
**詳細**: `.claude/skills/gemini-image/SKILL.md` 参照

| カテゴリ | # | 内容 |
|---------|---|------|
| お気に入り | 1-12 | ピクセル3種, アニメ, アイソメ, カワイイ, 絵本, 劇場版, ゲームCG, 浮世絵, 水墨画, ローポリ |
| アキバ系 | 13-16 | 萌え, アイドル, コスプレ, ちびキャラ |
| ギャル系 | 17-18 | ポップ, ストリート |
| 日本アニメ | 19 | クラシック |
| 深夜アニメ | 20-21 | ファンタジー, 日常系 |
| ポップカルチャー | 22-23 | 原宿ポップ, 渋谷カルチャー |
| 実写 | 24-30 | シネマティック, ポートレート, ストリートスナップ, ドラマチック, ソフトフォーカス, ネオン夜景, ドキュメンタリー |

**リファレンス**: `絵のタッチ参考/style-catalog/style-XX.png`

### 最重要原則: わかりやすさ

**画像の目的**: 視聴者に内容を直感的に伝える
- 技術的な美しさよりも**わかりやすさ**を優先
- 複雑なデザインよりもシンプルで明確なビジュアル
- 抽象的な表現よりも具体的でわかりやすい表現

### 画像スタイル選定フロー

ユーザーが「内容が分かりづらい」と感じた場合：

1. **10パターンの画像を生成**
   - 1ページ目の最初のシーン（例: mb-01a）で試作
   - 異なるスタイル・構図・表現方法で生成
   - それぞれに簡単な説明を付ける

2. **比較HTMLで提案**
   - グリッドレイアウトで一覧表示
   - クリック選択UI
   - スタイル説明付き

3. **ユーザー選択後、全シーン再生成**
   - 選択されたスタイルで全シーンを統一して生成
   - プレビューHTMLで確認

### 推奨スタイル例

| スタイル | 特徴 | 推奨用途 |
|---------|------|---------|
| シンプルなアイコン | わかりやすさ最優先 | 技術解説・概念説明 |
| インフォグラフィック風 | 情報整理重視 | データ・統計・比較 |
| マンガ・コミック風 | 親しみやすい | ストーリー・会話 |
| 3Dレンダリング風 | 立体的でわかりやすい | 製品・サービス紹介 |
| 手描きスケッチ風 | カジュアル、温かみ | 日常・エッセイ |

## 翻訳動画の保存ルール

**保存場所**: `翻訳動画/`

海外の動画を日本語に翻訳したものは全てこのフォルダに保存する。

**フォルダ構成例**:
```
翻訳動画/
├── twitter_video.mp4          # 元動画
├── twitter_video_japanese.mp4 # 日本語吹き替え版
├── japanese_script.txt        # 日本語台本
├── japanese_audio.m4a         # 日本語音声
└── segments/                  # 音声セグメント
```

**命名規則**:
- 元動画: `[プラットフォーム]_video.mp4`
- 翻訳版: `[プラットフォーム]_video_japanese.mp4`
- 台本: `japanese_script.txt`

