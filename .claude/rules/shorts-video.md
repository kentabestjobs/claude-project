---
paths:
  - "src/compositions/*Shorts*"
  - "src/compositions/*Short*"
---

# ショート動画（縦動画）ルール

## アスペクト比

- **ショート動画の画像は必ず 9:16（縦長）で生成**
- generate-image.ts の aspect_ratio を `"9:16"` に設定
- 16:9で生成して90度回転はNG（画像が切れる）
- 解像度: 2K

## コンポーネント設定

- Root.tsx の width/height: `1080 x 1920`
- SimpleFadeIn: objectFit: "cover" で縦画像をフィル

## 字幕（ShortsSubtitle）

- 位置: 上部 8%
- フォントサイズ: 72px
- フォントウェイト: 800
- 行間: **lineHeight: 1.4**（1.8は広すぎる）
- 背景: 黒グラデーション（上下フェード）
- 最大幅: 95%
- whiteSpace: pre-line

### 🔴 改行制御（必須）

**1行最大約13全角文字**（1080px × 95% ÷ 72px ≈ 14.25）

- 14文字以上の字幕は**必ず明示的\nで改行**（ブラウザ自動改行は禁止）
- **行幅バランス**: 各行の文字数差は±3文字以内（均等分割）
- **禁止**: 1文字だけの行、カタカナ複合語の途中改行、行幅比1:2以上
- **詳細ルール**: `.claude/rules/subtitle-formatting.md` 参照
- **確認方法**: subtitle-review HTML（STEP 2で必須生成）
  - **白背景**、OKボタンなし、**改行NG（オレンジ）/ 縦横NG（赤）の2種類**
  - フィルター: 全表示 / 変更あり / 改行NGのみ / 縦横NGのみ
  - フォントサイズ: **JSで動的計算**（CSS `cqi`単位は使用禁止）

## 🔴 エンディング廃止（2026年2月25日）

**黒背景+白文字のエンディングシーンは廃止。台本の最終読み上げシーンで動画を終了する。**

## 🔴 字幕コンポーネント選択ルール（ボイス別）

**メインボイス（FISH_AUDIO_REFERENCE_ID）使用時**:
- **ShortsSubtitle（top:8%）を使用** — キャラクターの顔と字幕が被るため上部固定
- エンディング廃止済み（最終読み上げシーンで終了）

**サブボイス（FISH_AUDIO_VOICE_SUB）使用時**:
- コンテンツに応じて選択（CenterSubtitle or ShortsSubtitle）

**判断基準**: 画像にキャラクター（人物・アバター）が映る動画はShortsSubtitle推奨

## 画像生成の注意

- プロンプトに `portrait orientation vertical composition` を追加
- 縦構図を明示しないとGeminiが横構図で生成することがある
- 生成後、画像が回転していないか目視確認必須

### 🔴🔴🔴 最重要: コンテンツ回転問題（2026年2月12日更新）

**Gemini 3 Proは9:16解像度で生成しても、中身のコンテンツを90度回転させて描画することがある。**

**症状**: ピクセル解像度は正しく9:16（例: 1536x2752）だが、キャラクター・家具・テキストが横向き。
**発生率**: v2プロンプトでも約10〜15%（v1では20%）
**sipsやfileコマンドでは検出不可** — 解像度は正しいため。

#### プロンプト強化 v3（必須・2026年2月12日更新）

v2でも回転率10-15%だったため、プロンプト構造を根本的に変更。
**シーンプロンプトの先頭（STYLEより前）にアンチ回転を配置する。**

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

**STYLEにも必須追加**:
```
portrait orientation vertical composition, front view eye-level camera angle, character standing upright on ground, vertical phone screen layout
```

**プロンプトの構造順序（重要）**:
```
[ANTI_ROTATION], [NO_TEXT], [STYLE], [シーン固有のプロンプト]
```
→ アンチ回転をプロンプトの**最初**に置くことで、モデルへの影響を最大化する。

#### 🔴🔴🔴 生成後の検証 — 2段階チェック（必須）

**ショート動画は2段階で画像方向をチェックする。どちらもスキップ厳禁。**

##### 第1段階: check:orientation（STEP 1 画像生成直後）

```bash
npm run check:orientation [prefix]
# → out/CNT-XXXXX-STEP-01-check-orientation-[動画名].html が生成される
# → http://localhost:8890/CNT-XXXXX-STEP-01-check-orientation-[動画名].html をユーザーに提示
# ※ スクリプトがCNT-STEP形式に非対応の場合は手動リネームする
```

**フロー**:
1. `npm run check:orientation [prefix]` でチェックHTML生成
2. ユーザーにURLを提示して全画像のOK/NG判定を依頼
3. NG画像があれば: 削除 → `npm run image` → 再チェック
4. **全画像OKになるまでプレビューHTML生成に進まない**

**🔴 黒背景画像の許容（2026年2月20日追加）**:
黒背景・暗い背景の画像はOK扱い（夜景、サーバールーム等の意図的演出）。
NG判定は「キャラクターが90度回転」「重力方向がおかしい」場合のみ。

##### 第2段階: subtitle-review HTML（STEP 2 字幕レビュー時）

**subtitle-reviewには「画像回転NG」ボタン（紫）を含める。**
字幕レビュー時に画像の向きも同時確認する。

- 画像回転NGが見つかった場合 → **STEP 1に戻って画像を再生成**（STEP 2の字幕修正ではない）
- 再生成後は check:orientation を再度実行し、全OKを確認

##### 画像再生成後の必須アクション

- 再生成した画像は `public/generated/` と `out/images/` の両方にコピー
- **🔴 レンダリング済みMP4がある場合 → 必ず再レンダリング**（MP4は古い画像のまま残る）
- check:orientation を再実行して全OK確認

**チェックポイント**:
1. キャラクターが正立しているか（頭が上、足が下）
2. 家具が正しい向きか（机の天板が水平、椅子の足が下）
3. テキストやUIが読める向きか
4. 重力方向が画像の上→下か

**「解像度が9:16だからOK」は誤り** — コンテンツの向きが正しいかを必ず確認すること。

#### 再生成のプロンプト例

回転画像の再生成時は、元のプロンプトに以下を**先頭に**追加:

```
CRITICAL FIX: Previous generation had ROTATED content (scene was sideways).
This MUST be a VERTICAL portrait composition:
- Character standing UPRIGHT with head at top, feet at bottom
- Scene looks natural on a vertically-held phone
- DO NOT create a landscape scene - compose directly for portrait viewing
```
