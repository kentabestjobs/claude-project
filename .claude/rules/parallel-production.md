# 複数動画の同時制作ルール（並列制作）

## 事故履歴

**2026-02-23**: 3本の台本を同時に「動画作って」と依頼。親エージェントが3つのworktreeエージェントを並列起動し、各エージェントがSTEP 1→4を自律完走。ユーザー確認ステップ（STEP 2プレビュー、STEP 2.5 fix-check、STEP 3字幕レビュー、STEP 4完成動画）が全てスキップされた。

**根本原因**: worktree隔離されたエージェントはユーザーと直接対話できないため、確認HTMLを生成しても誰も見ない。にもかかわらず全工程を自律実行してしまった。

### 成功実績

**2026-03-06**: 3本の台本（CNT-00950, CNT-00740, CNT-00859）を同時にSTEP 1並列実行。worktreeエージェント3つが素材生成のみ実行し、STEP 2以降は親エージェントが1本ずつ順番にユーザー確認を実施。ルール通りの正しいフロー。

---

## 🔴🔴🔴 絶対ルール

### worktreeエージェントはSTEP 1（素材生成）まで

**worktree（`isolation: "worktree"`）で起動されたエージェントが実行してよいのはSTEP 1のみ。**

```
✅ worktreeエージェントがやること:
  - 台本読み込み
  - TTS音声生成（npm run tts）
  - 画像生成（npm run image）
  - 画像方向チェック（ショート動画の場合）
  - 素材の品質確認（重複チェック等）

❌ worktreeエージェントがやってはいけないこと:
  - STEP 2: プレビューHTML生成→ユーザー確認
  - STEP 2.5: fix-check HTML生成→ユーザー確認
  - STEP 3: 字幕レビュー
  - STEP 4: レンダリング・完成HTML
  - Root.tsxの編集
  - video-index.jsonの更新
```

### STEP 2以降は親エージェントが順番に実施

**素材生成が完了したら、親エージェントが1本ずつ順番にSTEP 2→4を実施する。**

```
正しいフロー（3本同時依頼の場合）:

Phase 1: 素材生成（並列OK）
  ├─ worktree-A: CNT-00923 STEP 1（TTS + 画像）
  ├─ worktree-B: CNT-00929 STEP 1（TTS + 画像）
  └─ worktree-C: CNT-00924 STEP 1（TTS + 画像）

Phase 2: ユーザー確認 + レンダリング（1本ずつ順番）
  ├─ CNT-00923: STEP 2 → ユーザー確認 → STEP 3 → STEP 4 → 完成
  ├─ CNT-00929: STEP 2 → ユーザー確認 → STEP 3 → STEP 4 → 完成
  └─ CNT-00924: STEP 2 → ユーザー確認 → STEP 3 → STEP 4 → 完成
```

### worktreeの素材をメインリポジトリに統合

**worktreeで生成された素材は、STEP 2の前にメインリポジトリにコピーする。**

```bash
# worktreeから素材をコピー
cp worktree/skills-demo/public/audio/[prefix]-*.mp3 skills-demo/public/audio/
cp worktree/skills-demo/public/generated/[prefix]-*.png skills-demo/public/generated/
cp worktree/skills-demo/out/images/[prefix]-*.png skills-demo/out/images/
```

---

## 親エージェントのディスパッチ方法

### Task toolの使い方

```
prompt内に以下を明記:
「STEP 1（素材生成）のみ実行してください。
 STEP 2以降（プレビューHTML、レンダリング、完成HTML）は実行しないでください。
 素材生成が完了したら、生成されたファイル一覧を報告してください。」
```

### エージェントへの指示テンプレート

```
台本: [台本ファイルパス]
スタイル: #[番号] [スタイル名]
動画名: [英語名]
プレフィックス: [prefix]

実行範囲: STEP 1のみ（素材生成）
- npm run tts でTTS音声生成
- npm run image で画像生成
- ショート動画の場合: npm run check:orientation [prefix]
- 完了後: 生成ファイル一覧とSCENE_FRAMES値を報告

⚠️ STEP 2以降は実行禁止（親エージェントが実施）
```

---

## チェックリスト（親エージェント用）

### Phase 1完了時の確認

- [ ] 全worktreeの素材生成が完了
- [ ] 各動画の音声ファイルが存在（public/audio/[prefix]-*.mp3）
- [ ] 各動画の画像ファイルが存在（public/generated/[prefix]-*.png）
- [ ] SCENE_FRAMES値が報告されている

### Phase 2（1本ずつ）

- [ ] 素材をメインリポジトリにコピー
- [ ] STEP 2: プレビューHTML生成 → ユーザー確認
- [ ] STEP 2.5: 修正があればfix-check HTML → ユーザー確認
- [ ] STEP 3: コンポーネント作成 → 字幕レビューHTML → ユーザー確認 → validate:audio
- [ ] STEP 4: レンダリング実行 → 完成HTML生成 → ユーザー確認
- [ ] video-index.json登録
