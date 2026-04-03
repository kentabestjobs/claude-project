# distribute-zip スキル

`.claude` フォルダを配布用ZIPにパッケージングする。

## トリガーワード

「ZIP化」「配布ZIP」「パッケージ」「distribute」「ZIP作って」

## ファイル名フォーマット

```
YYYY-MM-DD_HHMM_remotion-skills-claude.zip
```

例: `2026-03-26_0645_remotion-skills-claude.zip`

## 出力先

プロジェクトルート直下（`skills-demo/` と同じ階層）

## 実行手順

### 1. 配布前チェック（全項目パスしないとZIP化しない）

```bash
cd /path/to/project

# 1. シークレットがないか
grep -r "sk_\|sk-\|key-" .claude/ --include="*.md" --include="*.html" --include="*.ts" --include="*.json" | grep -v node_modules | grep -v ".env.example"
# → 出力なしが正常

# 2. サンプル画像30枚
ls .claude/resources/style-samples/style-*.jpg | wc -l
# → 30

# 3. デフォルトBGM
ls .claude/resources/bgm/default-bgm.mp3
# → 存在すること

# 4. .env.exampleにAPIキー実値がないか
grep -E "^(FAL_KEY|FISH_AUDIO_API_KEY)=.{10}" .claude/.env.example
# → 出力なしが正常（フリーモデルIDは含まれてOK）

# 5. 個人情報
grep -ri "hika\|kuriemi\|yuzhiyong" .claude/ --include="*.md" --include="*.html" --include="*.ts" --include="*.json" | grep -v node_modules
# → 出力なしが正常

# 6. HTMLテンプレート4種
ls .claude/templates/*.html | wc -l
# → 4

# 7. scaffold
ls .claude/scaffold/package.json .claude/scaffold/src/index.ts .claude/scaffold/src/Root.tsx
ls .claude/scaffold/src/components/*.tsx | wc -l
# → 4
ls .claude/setup.sh
# → 存在すること

# 8. settings.json defaultMode
python3 -c "
import json
d = json.load(open('.claude/settings.json'))
m = d.get('permissions',{}).get('defaultMode','')
valid = ['acceptEdits','bypassPermissions','default','dontAsk','plan','auto']
ok = m in valid
print(f'defaultMode: {m} → {\"✅\" if ok else \"❌\"}')
if not ok: exit(1)
"
```

### 2. ZIP作成

```bash
TIMESTAMP=$(date +"%Y-%m-%d_%H%M")
ZIPNAME="${TIMESTAMP}_remotion-skills-claude.zip"

cd /path/to/project
zip -r "$ZIPNAME" .claude/ \
  -x ".claude/.env" \
  -x ".claude/*.backup" \
  -x "*.DS_Store" \
  -x "__MACOSX/*"

ls -lh "$ZIPNAME"
```

### 3. 古いZIPの処理

新しいZIPを作成したら、古いZIPファイル（日付なしの `remotion-skills-claude.zip` 等）は削除してよい。
ただし、過去の日付付きZIPは履歴として残す（ユーザーが明示的に削除を指示しない限り）。

### 4. 結果報告

```
✅ 配布ZIP作成完了

ファイル: [ファイル名]
サイズ: [サイズ]
チェック: 全8項目パス

含まれるもの:
- CLAUDE.md（自動セットアップ指示付き）
- scaffold/（skills-demo/ 骨格19ファイル）
- setup.sh（ワンコマンドセットアップ）
- resources/（BGM・スタイルカタログ・サンプル画像30枚）
- templates/（HTML4種）
- skills/（9スキル）
- agents/（4エージェント）
- rules/（ルールファイル群）
- settings.json
- .env.example
```
