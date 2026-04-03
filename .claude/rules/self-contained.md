# .claude 配布時の自己完結ルール

## 最重要原則

**`.claude` フォルダだけをZIP化して配布 → 受け取った人が同じ動画制作挙動を再現できる。**
**常にこの前提を意識して開発・メンテナンスを行うこと。**

---

## .claude 内に同梱されているリソース

| リソース | パス | 用途 |
|---------|------|------|
| デフォルトBGM | `resources/bgm/default-bgm.mp3` | ジャズ・ループ素材。初回セットアップ時に自動コピー |
| スタイルカタログHTML | `resources/style-catalog.html` | 30種スタイル選択UI |
| スタイル定義 | `resources/style-catalog.md` | スタイルプロンプト一覧 |
| サンプル画像30枚 | `resources/style-samples/style-XX.jpg` | カタログ用サムネイル |
| HTMLテンプレート4種 | `templates/*.html` | preview/subtitle-review/fix-check/completion |
| .env.example | `.env.example` | APIキー設定テンプレート |
| プロジェクト骨格 | `scaffold/` | skills-demo/ の自動生成用テンプレート |
| セットアップスクリプト | `setup.sh` | skills-demo/ の自動セットアップ |

## 初回セットアップで自動配置されるもの

| ソース（.claude内） | コピー先 | タイミング |
|--------------------|---------|-----------|
| `scaffold/` 全体 | `skills-demo/` | skills-demo/ 未検出時に `setup.sh` で自動コピー |
| `resources/bgm/default-bgm.mp3` | `skills-demo/public/bgm/bgm.mp3` | setup.sh 内で自動コピー |
| `.env.example` | `skills-demo/.env`（対話的に値を入力） | setup.sh 内で自動コピー |

## 外部参照の禁止

`.claude/` 内のファイル（AGENT.md, SKILL.md, rules等）は、以下への直接依存を避ける:

```
❌ 禁止: out/, scripts/, public/ への固定パス依存
  → .claude外にしか存在しないリソースを前提にしない

✅ 許可: .claude/resources/, .claude/templates/ への参照
  → 配布パッケージ内で完結

✅ 許可: skills-demo/ への参照（プロジェクト本体として必要）
  → ただしセットアップで自動生成・自動コピーされるもののみ
```

### 🔴 確認HTMLの画像パスルール

**確認HTML（out/*.html）が画像を参照する場合、`../public/generated/` を直接参照する。**
**`out/images/` へのコピーに依存しない。コピー失敗で画像がブロークンになる事故を防止。**

```
✅ 正しい: <img src="../public/generated/[file]">
❌ 禁止: <img src="./images/[file]">（コピー依存）
```

## リソース更新時のチェックリスト

### スタイルサンプル画像を更新した場合

- [ ] `resources/style-samples/style-XX.jpg` を差し替え
- [ ] 画像の内容がスタイル名（style-catalog.md の日本語名）と一致しているか目視確認
- [ ] `resources/style-catalog.html` を開いて表示を確認

### BGMを変更した場合

- [ ] `resources/bgm/default-bgm.mp3` を差し替え
- [ ] AGENT.md のBGM説明が新しいファイルと整合しているか確認

### テンプレートを更新した場合

- [ ] `templates/*.html` を編集
- [ ] DATAオブジェクトの構造が変わっていないか確認
- [ ] AGENT.md のテンプレート使用部分と整合しているか確認
- [ ] 縦動画（portrait）と横動画（landscape）の両方で表示が正常か確認

## 配布前の最終チェック

```bash
# 1. 個人情報がないか確認
grep -r "sk_\|sk-\|key-" .claude/ --include="*.md" --include="*.html"
# → 出力なしが正常

# 2. サンプル画像が30枚揃っているか
ls .claude/resources/style-samples/style-*.jpg | wc -l
# → 30が正常

# 3. デフォルトBGMが存在するか
ls -la .claude/resources/bgm/default-bgm.mp3
# → ファイルが存在すること

# 4. .env.example にAPIキーの実値が入っていないか（フリーモデルIDはOK）
grep -E "sk-|sk_|key-" .claude/.env.example
# → 出力なしが正常（フリーモデルIDのデフォルト値は含まれてOK）

# 5. 個人情報・非公開IDがないか
grep -ri "hika\|kuriemi\|yuzhiyong" .claude/
# → 出力なしが正常

# 6. HTMLテンプレート4種が揃っているか
ls .claude/templates/*.html | wc -l
# → 4が正常（preview, subtitle-review, fix-check, completion）

# 7. scaffold が揃っているか
ls .claude/scaffold/package.json .claude/scaffold/src/index.ts .claude/scaffold/src/Root.tsx
ls .claude/scaffold/src/components/*.tsx | wc -l
# → 4が正常（SimpleFadeIn, CenterSubtitle, ShortsSubtitle, MovieSubtitle）
ls .claude/setup.sh
# → ファイルが存在すること

# 8. 🔴 settings.json の defaultMode が有効値か確認
python3 -c "import json; d=json.load(open('.claude/settings.json')); m=d.get('permissions',{}).get('defaultMode',''); valid=['acceptEdits','bypassPermissions','default','dontAsk','plan','auto']; print(f'defaultMode: {m} → {\"✅ OK\" if m in valid else \"❌ NG（有効値: \" + str(valid) + \"）\"}')"
# → "default" ✅ OK が正常
```

## 🔴 settings.json の有効値ルール

**`permissions.defaultMode` の有効値（Claude Code公式）**:

| 値 | 説明 |
|----|------|
| `default` | 標準（ツール実行前にユーザー確認） |
| `acceptEdits` | ファイル編集を自動承認 |
| `plan` | Plan Mode（分析のみ・修正不可） |
| `dontAsk` | 自動拒否（allowルール事前承認のみ実行） |
| `bypassPermissions` | 全許可チェックスキップ（隔離環境のみ） |
| `auto` | 自動モード |

**❌ `"ask"` は無効値** → Claude Codeが起動時にエラーを出す。
**✅ 配布用のデフォルト推奨値: `"default"`**

## 事故履歴

| 日付 | 事象 | 対処 |
|------|------|------|
| 2026-02-14 | .claude配布用クリーンアップ初回実施 | ElevenLabs全削除・個人パス除去・ボイスID除去 |
| 2026-02-25 | BGMが.claude内に未同梱だった | `resources/bgm/default-bgm.mp3` を追加、AGENT.mdに自動コピーロジック追加 |
| 2026-02-25 | style-29.jpg がネオン夜景でなく昼間のポートレートだった | 正しいネオン夜景画像で再生成・差し替え |
| 2026-03-07 | BGM説明を「ジャズ風」→「ジャズ・ループ素材（フェードクロス不要）」に修正 | CLAUDE.md, user-extensions.md, .env.example を更新 |
| 2026-03-07 | .env.exampleにフリーボイスID 3つをデフォルト設定 | APIキーのみ取得すれば即使用可能に |
| 2026-03-07 | 個人ボイスID管理ルール明確化 | `.claude/`内に個人IDを書かない。`skills-demo/.env`のみ |
| 2026-03-18 | settings.json の `defaultMode: "ask"` が無効値で購入者がClaude Code起動不可 | `"default"` に修正。配布前チェックにsettings.json検証を追加。有効値一覧をルールに明記 |
| 2026-03-19 | 配布先でcheck-orientation HTMLの画像が全てブロークン | `out/images/`コピー廃止→`../public/generated/`直接参照に変更 |
| 2026-03-25 | 配布先でskills-demo/が存在せず動かない。購入者から「どうすればいい？」の問い合わせ多数 | `scaffold/` + `setup.sh` を追加。skills-demo/未検出時に自動セットアップ |
