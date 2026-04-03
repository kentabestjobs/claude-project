---
paths:
  - "src/compositions/**/*.tsx"
  - "scripts/**/generate-tts*.ts"
  - "scripts/**/convert-audio*.ts"
  - "public/audio/**"
---

# 音声処理ガイドライン

## 🔴🔴🔴 台本忠実性ルール（2026年2月26日追加）

**TTSテキスト（読み文字）は台本の「Fish Audio読み上げ用」セクションの文言を忠実に使用する。**
**台本にない数字・金額・固有名詞

```
Remotionは public/audio から音声を読む
out/audio を変換しても効果なし
```

**staticFile()の参照先**: `public/` ディレクトリ

## 音声処理ワークフロー（2026年2月10日更新）

1. TTS生成（Fish Audio / public/audioに保存）: `npm run tts`
   - **漢字混じりテキストをそのまま渡す**（平仮名変換不要）
2. 倍速変換（**ボイスにより異なる**）:
   - **メインボイス（FISH_AUDIO_REFERENCE_ID）**: 変換なし（デフォルト1.0倍）
   - **サブボイス（FISH_AUDIO_VOICE_SUB）**: 1.4倍速に変換（デフォルト）
3. 検証: `npm run validate:audio [コンポーネント.tsx]`
4. コンポーネント作成（playbackRate使用禁止）

## playbackRate使用禁止

RemotionのplaybackRate問題を回避するため、音声は事前にffmpegで変換。

```tsx
// 禁止
<Audio src={staticFile("audio/scene.mp3")} playbackRate={1.4} />

// 正しい（事前に1.4倍速に変換済み）
<Audio src={staticFile("audio/scene.mp3")} volume={2.2} />
```

## フレーム数計算

**変換後の音声長に基づいて計算**:
```
フレーム数 = Math.ceil(変換後の音声秒数 * 30) + 5
```

**例**: 変換後2.13秒の音声
```
Math.ceil(2.13 * 30) + 5 = Math.ceil(63.9) + 5 = 69フレーム
```

## レンダリング前の必須検証

```bash
npm run validate:audio src/compositions/[コンポーネント名].tsx
```

**ステータス判定**:
| マージン | ステータス | アクション |
|---------|-----------|-----------|
| < 0 | エラー | レンダリング中止 |
| 0〜4 | 警告 | フレーム数増加推奨 |
| ≥ 5 | OK | レンダリング可能 |

## 🔴 二重変換防止（2026年2月10日追加）

**1.4倍速変換は1回だけ。再生成時に二重変換しないこと。**

**問題**: TTS再生成→1.4倍速変換の際、既に変換済みのファイルに再度atempoをかけると1.96倍速になる

**再発防止ルール**:
1. 1.4倍速変換後は必ず`public/audio`と`out/audio`の長さを照合
2. 部分再生成時は対象ファイルのみ変換（全ファイル一括変換しない）
3. 変換後の検証コマンドを必ず実行:

```bash
# 二重変換チェック（public/audioとout/audioの長さが一致するか）
for f in public/audio/[prefix]-*.mp3; do
  base=$(basename "$f")
  p=$(ffprobe -v quiet -show_entries format=duration -of csv=p=0 "$f")
  o=$(ffprobe -v quiet -show_entries format=duration -of csv=p=0 "out/audio/$base")
  if [ "$p" != "$o" ]; then
    echo "❌ 不一致: $base (public=${p}s / out=${o}s)"
  fi
done
echo "✅ チェック完了"
```

**部分再生成時の正しい手順**:
```bash
# 1. 対象ファイルのみTTS再生成
# 2. 対象ファイルのみ1.4倍速変換
for f in ak-01b ak-03a; do
  ffmpeg -y -i "public/audio/${f}.mp3" -filter:a "atempo=1.4" "/tmp/temp.mp3" && mv "/tmp/temp.mp3" "public/audio/${f}.mp3"
done
# 3. 変換したファイルをout/audioにコピー
cp public/audio/ak-01b.mp3 public/audio/ak-03a.mp3 out/audio/
# 4. 長さ照合で二重変換がないか確認
```

## 🔴 速度変更時は全音声の完全再生成が必須（2026年2月10日追加）

**ボイス変更や倍速設定を変更した場合、部分再生成ではなく全ファイルを削除して完全再生成する**

**問題**: 3ファイルだけ再生成して残り50ファイルは旧速度のまま → 動画全体で速度が不統一

**正しい手順**:
```bash
# 1. 全音声ファイルを削除（部分削除NG）
rm -f public/audio/[prefix]-*.mp3

# 2. generate-tts スクリプトで全件再生成
npm run tts

# 3. SCENE_FRAMESを全て再計算（TTSスクリプトが出力する値を使用）
# 4. Root.tsx の durationInFrames を SCENE_FRAMES 合計に一致させる
# 5. out/audio にコピー
cp public/audio/[prefix]-*.mp3 out/audio/
```

**注意**: generate-tts.ts は既存ファイルをスキップする（`fs.existsSync`チェック）ため、速度変更時は必ず全ファイルを削除してから実行すること

## 🔴 generate-tts.ts の統合ワークフロー（2026年2月10日追加）

**generate-tts.ts はジェットカット + ボイス別速度変換 + フレーム数計算を内蔵している**

```
npm run tts で実行される処理:
1. TTS生成（Fish Audio API）
2. ジェットカット（無音部分削除）
3. ボイス別速度変換（メインボイス: スキップ / サブボイス: 1.4倍速）
4. フレーム数計算（ffprobe → Math.ceil(秒数 * 30) + 5）
```

**→ 別途 `npm run audio:speed` を実行する必要はない（二重変換の原因になる）**

## ⚠️ validate-audio-frames.ts の prefix 検出問題（2026年2月10日追加）

**public/audio に複数動画のファイルが混在すると、prefix 自動検出が失敗する**

**原因**: 古い音声ファイル（01_male_eh.mp3 等）が先にマッチし、正しい prefix が検出されない

**回避方法**: フレーム値は generate-tts.ts の出力を直接使用する（ffprobe 計算済み）

## 🔴 TTS多義漢字の読み分けルール（2026年2月26日追加）

**Fish Audio TTSは漢字の読みを文脈から推定するが、多義漢字は誤読することがある。**
**誤読リスクの高い漢字はひらがな表記 or 別の表現に書き換える。**

### 事故歴

| 日付 | 漢字 | 誤読 | 正しい読み | 対処 |
|------|------|------|-----------|------|
| 2026-02-26 | 「生の思考」 | なまのしこう | ありのままの / なまの | 「ありのままの思考」に書き換え |
| 2026-03-03 | 「正しく」 | まさしく | ただしく | TTSテキストで「ただしく」にひらがな化 |

### 🔴 誤読リスクの高い漢字一覧（TTS作成時に確認）

| 漢字 | 危険な読み | 安全な書き換え |
|------|-----------|--------------|
| **正しく** | ただしく/まさしく | Fish Audioが「まさしく」と読む → TTSで「ただしく」にひらがな化 |
| **生** | なま/せい/しょう/いきる | 文脈で曖昧なら「ありのまま」「ライブ」等に書き換え |
| **行** | いく/おこなう/ぎょう/こう | 「実行」→OK / 「行った」→「おこなった」or「いった」を明示 |
| **下** | した/くだ/さ/げ/もと | 「下がる」→OK / 「以下」→OK / 曖昧なら仮名に |
| **上** | うえ/あ/のぼ/じょう/かみ | 「上がる」→OK / 曖昧なら仮名に |
| **分** | わ/ぶん/ふん/ぷん | 「5分」→OK / 「分かる」→「わかる」に書き換え推奨 |
| **間** | あいだ/ま/かん/けん | 「時間」→OK / 「間に合う」→OK / 曖昧なら仮名に |
| **重** | おも/じゅう/かさ/え | 「重要」→OK / 「重ねる」→OK / 曖昧なら仮名に |

### 対処フロー

1. TTSテキスト作成時に上記リストの漢字を含む箇所をチェック
2. 文脈から一意に読みが確定しない場合 → ひらがな or 別表現に書き換え
3. プレビューHTML（STEP 2）で音声を聴いて誤読を発見 → fix-check（STEP 2.5）で修正

**原則**: 漢字混じりテキストをそのまま渡す（CLAUDE.md）が、**多義漢字で誤読リスクがある場合は例外的にひらがな化・言い換えを行う**

## BGM/TTS音量設定

- BGM: `volume={0.06}`（≈ -25dB）+ `loop`
- TTS: `volume={2.2}`

### BGM仕様

- **デフォルトBGM**: ジャズ・ループ素材（76.8秒・mean -11.1dB）
- **ループ素材のためフェードイン/アウト・クロスフェード不要**
- Remotionの `loop` 属性で無限ループ再生
- カスタムBGMの音量調整: `.claude/rules/user-extensions.md` の変換表を参照
