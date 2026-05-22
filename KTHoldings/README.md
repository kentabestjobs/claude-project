# KTHoldings

KTHoldings（仮称）の事業ポートフォリオを束ねる作業ディレクトリ。
クライアント別の事業フォルダと、全社横断の共通プラットフォーム／ツールを集約する。

## ディレクトリ構造

```
KTHoldings/
├── CLAUDE.md                  全社共通ガイド（AIアシスタント向け）
├── reorganize.sh              現リポジトリから素材をコピーする再編スクリプト
├── .claude/
│   └── agents/                役割別エージェント定義
│       ├── copywriter.md         コピー執筆
│       ├── financial-researcher.md  金融・経済リサーチ
│       └── editor.md             編集・校正・ファクトチェック
├── clients/                   クライアント別の事業フォルダ
│   ├── HSP/                   ← HSPの傘下事業
│   │   ├── MoneyHeroes/       投資メディア事業
│   │   └── tax-save/          節税商品事業（仮称）
│   └── hoshicompass/          クライアント（中身は今後追加）
└── platform/                  全社共通プラットフォーム／ツール
    ├── meta-ads-pdca/         Meta広告 PDCA 自動化（全社横断）
    └── skills-demo/           Remotion AI動画制作プラットフォーム
```

## セットアップ手順

### 1. 初回コピー

現リポジトリ（ClaudeCode/）から KTHoldings/ 配下に素材を複製する。

```bash
bash reorganize.sh
```

実行すると、現リポジトリの以下が KTHoldings/ 内にコピーされる。元データは触らない（copy モード）。

| コピー元 | コピー先 |
|---|---|
| `projects/money-heroes/backnumber/` | `clients/HSP/MoneyHeroes/backnumber/` |
| `projects/money-heroes/drafts/` | `clients/HSP/MoneyHeroes/drafts/` |
| `projects/crypto-tracker/` | `clients/HSP/MoneyHeroes/tools/crypto-tracker/` |
| `lp/ips-seminar-lp.html` | `clients/HSP/MoneyHeroes/lp/ips-seminar-lp.html` |
| `lp/tax-save/*.html` | `clients/HSP/tax-save/lp/` |
| `projects/meta-ads-pdca/` | `platform/meta-ads-pdca/` |
| `skills-demo/` | `platform/skills-demo/` |

### 2. 動作確認

```bash
find clients platform -maxdepth 3 -type d
```

### 3. クライアント追加時

新規クライアントは `clients/<クライアント名>/` を作って、配下に `CLAUDE.md` を1枚置くところから始める。事業が増えたら `clients/<クライアント名>/<事業名>/` を切る。

## 設計原則

- **クライアント vs プラットフォームを階層で分離**：`clients/` は売上・案件単位、`platform/` は全社横断の道具
- **CLAUDE.md は階層ごとに1枚**：ルート → クライアント → 事業 の3階層で、上位のルールを下位が継承する
- **役割別エージェント**：執筆・リサーチ・編集を分けて、丸投げではなく役割分担で進める
