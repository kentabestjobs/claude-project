# ユーザー拡張ガイド（BGM・スタイル追加）

## BGMの追加

### 保存場所

```
.claude/resources/bgm/
├── default-bgm.mp3        # デフォルトBGM（ジャズ風・配布時同梱）
├── [カスタム名].mp3         # ユーザー追加BGM
└── bgm-config.md          # 🔴 BGM設定一覧（このファイル内で管理）
```

### BGM設定一覧

**デフォルトBGM**は初回セットアップ時に `public/bgm/bgm.mp3` へ自動コピーされる。
カスタムBGMを使う場合は `public/bgm/bgm.mp3` を上書き。

| BGM名 | ファイル | dBレベル | Remotion volume | 用途 |
|-------|---------|---------|-----------------|------|
| デフォルト（ジャズ・ループ素材） | `default-bgm.mp3` | **-25dB** | **0.06** | 標準BGM（ループ・フェードクロス不要） |

### カスタムBGM追加手順

1. MP3ファイルを `.claude/resources/bgm/` に配置
2. 上のテーブルに追記（dBレベルとRemotion volumeを記入）
3. 使用時に `public/bgm/bgm.mp3` を上書きコピー

### dBレベル → Remotion volume 変換表

| dBレベル | volume値 | 音量の目安 |
|---------|---------|-----------|
| -15dB | 0.18 | やや大きめ |
| -20dB | 0.10 | 普通 |
| **-25dB** | **0.06** | **推奨（ナレーション邪魔しない）** |
| -30dB | 0.03 | 小さめ |
| -35dB | 0.018 | かなり小さい |

**計算式**: `volume = 10^(dB / 20)`

---

## スタイルの追加（#31以降）

### 保存場所

| 何を | どこに |
|------|-------|
| **スタイル定義（プロンプト）** | `.claude/resources/style-catalog.md` に #31〜 を追記 |
| **参考画像（サムネイル）** | `.claude/resources/style-samples/style-31.jpg` 等 |
| **字幕位置（上部/中央）** | `.claude/rules/style-tuning.md` の字幕位置マップに追記 |
| **カタログHTML** | `.claude/resources/style-catalog.html` のSTYLES配列に追記 |

### カスタムスタイル追加手順

#### 1. スタイル定義を追記

`.claude/resources/style-catalog.md` の末尾に追加:

```markdown
### カスタム (31〜)

| # | ID | 名前 | プロンプト |
|---|-----|------|----------|
| 31 | custom-minimalist | ミニマリスト | minimal clean geometric illustration, flat design... |
```

#### 2. 参考画像を保存

fal.ai Gemini 3 Proで生成してサムネイル化:

```bash
# 9:16 / 1Kで生成後
sips -s format jpeg -Z 400 /tmp/new-style.png --out .claude/resources/style-samples/style-31.jpg
```

**注意**: 画像の内容がスタイル名と一致していることを必ず確認

#### 3. 字幕位置を設定

`.claude/rules/style-tuning.md` の字幕位置マップに追記:

```markdown
| 31 | ミニマリスト | **上下中央** | **top** | カスタムスタイル |
```

**字幕位置の選択基準**:
- **上下中央（デフォルト）**: ほとんどのスタイルで推奨
- **上部8%**: 人物の顔が画面中央〜下部に大きく映るスタイル（実写ポートレート等）

#### 4. カタログHTMLに追加

`.claude/resources/style-catalog.html` のSTYLES配列に追記:

```javascript
{ id:31, name:"custom-minimalist", nameJa:"ミニマリスト", category:"カスタム" },
```

フィルターボタンにカテゴリを追加:
```html
<button class="filter-btn" data-cat="カスタム" onclick="filterCat('カスタム',this)">カスタム (1)</button>
```

---

## ボイス設定

### 配布時のデフォルトボイス

`.claude/.env.example` にフリーモデルID 3つがデフォルト設定済み。受け取った人はAPIキーだけ取得すればすぐ使える。

| 用途 | .env.example のキー | デフォルト値 |
|------|-------------------|------------|
| メインボイス | `FISH_AUDIO_REFERENCE_ID` | フリーモデルID（設定済み） |
| サブボイス | `FISH_AUDIO_VOICE_SUB` | フリーモデルID（設定済み） |
| 予備 | コメント記載 | フリーモデルID（設定済み） |

### ボイス切り替え

```bash
# skills-demo/.env を編集
FISH_AUDIO_REFERENCE_ID=（使いたいモデルID）
MAIN_VOICE_SPEED=1.0
```

### 🔴 個人ボイスIDの管理

**個人のFish AudioモデルID（非公開モデル）は `skills-demo/.env` にのみ記載する。**
**`.claude/` 配下のいかなるファイルにも個人ボイスIDを書かない。**
`.claude/` は全てZIPで配布されるため、個人情報・非公開IDが含まれてはならない。

---

## 注意事項

- カスタムリソースを追加しても、デフォルトの30スタイル・デフォルトBGMは削除しない
- 配布時はカスタムリソースも `.claude/` に含まれる（不要なら削除してから配布）
- **個人ボイスIDは `.claude/` に書かない** → `skills-demo/.env` のみ
