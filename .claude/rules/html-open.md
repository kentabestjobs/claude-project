# HTML自動オープンルール

## 🔴🔴🔴 HTMLは必ず `open` コマンドで自動的にブラウザで開く

**「開いてください」「ブラウザで確認してください」と言うだけは禁止。**
**必ず `open` コマンドを実行してブラウザを自動起動する。**

### 各STEPでの `open` コマンド

```bash
# STEP 1: スタイルカタログ
open .claude/resources/style-catalog.html

# STEP 2: プレビュー
open out/CNT-XXXXX-STEP-02-preview-[動画名].html

# STEP 2.5: fix-check
open out/CNT-XXXXX-STEP-02.5-fix-check-[動画名].html

# STEP 3: 字幕レビュー
open out/CNT-XXXXX-STEP-03-subtitle-review-[動画名].html

# STEP 4: 完成動画（localhost経由）
cd out && npx serve -l 8890 &>/dev/null &
open http://localhost:8890/CNT-XXXXX-STEP-04-[動画名].html
```

### ルール

1. **HTMLを生成したら即座に `open` コマンドで開く**（ユーザーに手動で開かせない）
2. **完成動画HTML（STEP 4）のみ localhost 経由で開く**（ダウンロードボタンが動作するため）
3. **STEP 1〜3 のHTMLは `open` で直接開いてOK**（静的HTML・ダウンロード機能不要）
4. **パスは省略せず絶対パスまたは相対パスを明記する**

### 🔴🔴🔴 確認HTMLの画像パスルール

**確認HTML（check-orientation, preview, subtitle-review等）は `../public/generated/` を直接参照する。**
**`out/images/` へのコピーに依存しない。コピー失敗で画像がブロークンになる事故を防止。**

```
✅ 正しい: <img src="../public/generated/vai-01a.png">
   → public/generated/ に画像がある限り必ず表示される

❌ 禁止: <img src="./images/vai-01a.png">
   → out/images/ へのコピーが必要 → コピー失敗でブロークン
```

### 事故履歴

| 日付 | 事象 | 対処 |
|------|------|------|
| 2026-03-07 | 「ブラウザで開いてください」と表示するだけで自動オープンしなかった | 全STEPで `open` コマンド必須化 |
| 2026-03-19 | .claude配布先でcheck-orientation HTMLの画像が全てブロークン。`out/images/`へのコピーが失敗し`./images/`パスが解決不能 | `../public/generated/`直接参照に変更。コピーステップを廃止 |
