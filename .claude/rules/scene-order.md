---
paths:
  - "src/compositions/**/*.tsx"
  - "src/videos/**/*.tsx"
---

# Remotion シーン順序ルール（2026年2月4日版）

## 🔴 Object.keys()の順序問題

**JavaScriptのObject.keys()は数値キーを文字列キーより先にソートする**

### 問題のあるコード

```typescript
// ❌ 問題: "02"と"14"が数値として先に来る
const SCENE_FRAMES = {
  "01a": 75,
  "02": 60,   // ← 数値キー
  "03a": 138,
  "14": 90,   // ← 数値キー
};

let currentFrame = 0;
const START: Record<string, number> = {};
Object.keys(SCENE_FRAMES).forEach((key) => {  // ← 問題！
  START[key] = currentFrame;
  currentFrame += SCENE_FRAMES[key];
});
// 結果: 数値キーが冒頭に来てしまう
```

### 正しいコード

```typescript
// ✅ シーン順序を明示的に配列で定義
const SCENE_ORDER = [
  "01a", "01b", "01c", "01d", "01e",
  "02",  // タイトル
  "03a", "03b", "03c", "03d", "03e", "03f",
  // ... 中略 ...
  "13a", "13b", "13c", "13d", "13e", "13f", "13g", "13h", "13i", "13j",
  "14",  // 最終シーン
];

let currentFrame = 0;
const START: Record<string, number> = {};
SCENE_ORDER.forEach((key) => {  // ← SCENE_ORDERを使う
  START[key] = currentFrame;
  currentFrame += SCENE_FRAMES[key];
});
```

## 🔴 エンディング廃止（2026年2月25日）

**黒背景+白文字のエンディングシーンは廃止。台本の最終読み上げシーンで動画を終了する。**
全シーンが画像+音声+字幕で構成される（特殊な黒背景シーンは不要）。

## 🔴 字幕の改行ルール（2026年2月4日追加）

**単語の途中で改行しない**

```typescript
// ❌ NG: 「できますが」が分割される
"03e": `従来のClaude CodeやChatGPTは「考える」ことはできますが\n「実行する」ことは...`
// → 画面では「できます」と「が」が別の行になる

// ✅ OK: 文の区切りで改行
"03e": `従来のClaude CodeやChatGPTは\n「考える」ことはできますが「実行する」ことは...`
```

**改行位置の目安**:
- 1行あたり20〜25文字程度
- 助詞（が、は、を、に）の前後で区切る
- 括弧内は分割しない

## チェックリスト

レンダリング前に以下を確認:

- [ ] SCENE_ORDERで順序を明示的に定義している
- [ ] Object.keys(SCENE_FRAMES)を直接使っていない
- [ ] エンディング廃止: 黒背景シーンを追加していない
- [ ] 字幕の改行位置が単語を分割していない
