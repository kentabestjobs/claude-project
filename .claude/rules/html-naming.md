---
paths:
  - "out/*.html"
  - ".claude/templates/*.html"
---

# HTML命名規則: CNT通し番号 + STEPインジケーター

## 概要

全ての制作物HTMLにCNT通し番号とSTEP番号を付与し、制作管理を統一する。

## CNT通し番号

台本の通し番号（例: `CNT-00877`）を全HTMLファイル名・タイトルに含める。

**CNT番号の取得元**: 台本ファイル名の先頭（例: `CNT-00877_17_2026-02-15_...md`）

## ファイル名規則

```
CNT-XXXXX-STEP-XX-[種別]-[動画名].html
```

| STEP | 種別 | ファイル名例 |
|------|------|-------------|
| 1 | style-catalog | `.claude/resources/style-catalog.html`（共通・CNT不要） |
| 1 | check-orientation | `CNT-00877-STEP-01-check-orientation-openclaw-oauth-ban.html` |
| 2 | preview | `CNT-00877-STEP-02-preview-openclaw-oauth-ban.html` |
| 2.5 | fix-check | `CNT-00877-STEP-02.5-fix-check-openclaw-oauth-ban.html` |
| 3 | subtitle-review | `CNT-00877-STEP-03-subtitle-review-openclaw-oauth-ban.html` |
| 4 | completion | `CNT-00877-STEP-04-openclaw-oauth-ban.html` |

## HTMLタイトル規則

```html
<title>[STEP-XX] CNT-XXXXX: 動画タイトル - 種別</title>
```

**例**:
- `[STEP-02] CNT-00877: OpenClaw OAuth BAN - プレビュー`
- `[STEP-02.5] CNT-00877: OpenClaw OAuth BAN - 修正チェック`
- `[STEP-03] CNT-00877: OpenClaw OAuth BAN - 字幕レビュー`
- `[STEP-04] CNT-00877: OpenClaw OAuth BAN - 完成動画`

## HTML内のSTEPバッジ

各HTMLのヘッダーにSTEPバッジを表示し、どの工程か一目で分かるようにする。

```html
<span class="step-badge">STEP 02</span>
```

**バッジの色**:
| STEP | 色 | 意味 |
|------|-----|------|
| 02 | #1a73e8（青） | プレビュー確認 |
| 02.5 | #ff6d00（オレンジ） | 修正チェック |
| 03 | #4caf50（緑） | 字幕レビュー |
| 04 | #667eea→#764ba2（紫グラデ） | 完成動画 |

## DATAブロックへの追加項目

テンプレートの`DATA`オブジェクトに以下を追加:

```javascript
const DATA = {
  cnt: "CNT-00877",      // 台本通し番号
  step: "STEP-02",       // 制作ステップ
  // ... 既存項目
};
```

## video-index.json への反映

完成動画登録時にCNT番号を`script`フィールドに記録:

```json
{
  "id": "VID-XXX",
  "name": "openclaw-oauth-ban",
  "title": "OpenClaw OAuth BAN解説",
  "script": "CNT-00877",
  "mp4": "openclaw-oauth-ban.mp4",
  "html": "CNT-00877-STEP-04-openclaw-oauth-ban.html",
  "status": "completed"
}
```

## 🔴 注意事項

- STEP 1（スタイルカタログ）は共通HTMLのためCNT不要
- CNT番号が不明な場合はユーザーに確認する
- 既存動画の命名は変更不要（新規制作から適用）
