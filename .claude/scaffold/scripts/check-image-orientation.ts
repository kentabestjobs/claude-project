/**
 * 画像方向チェックHTML生成スクリプト（ブロッキングステップ）
 *
 * ショート動画（9:16）の画像が正しい向きかを確認するためのHTMLを生成する。
 * Gemini 3 Proは9:16解像度でもコンテンツを90度回転させることがある（発生率15-20%）。
 * sips/fileの解像度チェックでは検出不可能なため、目視確認が必須。
 *
 * 使い方:
 *   npm run check:orientation [prefix]
 *   例: npm run check:orientation gcs
 *
 * 出力: out/check-orientation-[prefix].html
 *
 * ⚠️ このステップはショート動画制作の必須ブロッキングステップ。
 *    全画像がOKになるまでプレビューHTML生成に進んではいけない。
 */

import fs from "fs";
import path from "path";

const prefix = process.argv[2];

if (!prefix) {
  console.error("❌ プレフィックスを指定してください");
  console.error("   使い方: npm run check:orientation [prefix]");
  console.error("   例: npm run check:orientation gcs");
  process.exit(1);
}

// 画像ディレクトリ（public/generated を直接参照 — コピー不要）
// 🔴 out/images/へのコピーは廃止（コピー失敗で画像ブロークンになる事故防止）
// HTMLは ../public/generated/ を直接参照する（画像は常にここにある）
const generatedDir = path.join(process.cwd(), "public/generated");
const imgRelPath = "../public/generated";

let imageFiles: string[] = [];

if (fs.existsSync(generatedDir)) {
  imageFiles = fs.readdirSync(generatedDir)
    .filter(f => f.startsWith(`${prefix}-`) && f.endsWith(".png"))
    .sort();
}

if (imageFiles.length === 0) {
  console.error(`❌ ${prefix}-*.png が見つかりません`);
  console.error(`   検索先: ${generatedDir}`);
  process.exit(1);
}

console.log(`📁 画像ディレクトリ: ${generatedDir}`);

console.log(`🔍 画像方向チェックHTML生成`);
console.log(`   プレフィックス: ${prefix}`);
console.log(`   画像数: ${imageFiles.length}枚`);

const html = `<!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<title>画像方向チェック - ${prefix}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, sans-serif;
    background: #1a1a2e;
    color: #fff;
    padding: 20px;
    padding-bottom: 100px;
  }
  .header {
    text-align: center;
    margin-bottom: 20px;
    padding: 20px;
    background: linear-gradient(135deg, #e74c3c, #c0392b);
    border-radius: 12px;
  }
  .header h1 { font-size: 1.8em; margin-bottom: 8px; }
  .header p { opacity: 0.9; }
  .warning {
    background: #2d1b1b;
    border: 3px solid #e74c3c;
    border-radius: 12px;
    padding: 16px;
    margin-bottom: 20px;
    text-align: center;
    line-height: 1.6;
  }
  .warning strong { color: #e74c3c; }
  .stats {
    text-align: center;
    margin-bottom: 20px;
    font-size: 1.1em;
    padding: 12px;
    background: #16213e;
    border-radius: 8px;
  }
  .stats .ok { color: #2ecc71; font-weight: bold; }
  .stats .ng { color: #e74c3c; font-weight: bold; }
  .stats .uc { color: #f39c12; font-weight: bold; }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 16px;
  }
  .card {
    background: #16213e;
    border-radius: 10px;
    overflow: hidden;
    border: 3px solid #2c3e6e;
    transition: all 0.2s;
  }
  .card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.3); }
  .card.ok { border-color: #2ecc71; }
  .card.ng { border-color: #e74c3c; background: #2d1b1b; }
  .card-img {
    background: #0a0a1a;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 200px;
    position: relative;
  }
  .card-img img {
    max-width: 100%;
    max-height: 350px;
    object-fit: contain;
  }
  .card-label {
    position: absolute;
    top: 6px;
    left: 6px;
    background: rgba(0,0,0,0.75);
    padding: 3px 8px;
    border-radius: 4px;
    font-weight: bold;
    font-size: 0.85em;
  }
  .card-badge {
    position: absolute;
    top: 6px;
    right: 6px;
    font-size: 1.5em;
  }
  .card-actions {
    display: flex;
    gap: 8px;
    padding: 10px;
  }
  .btn {
    flex: 1;
    padding: 10px;
    border: none;
    border-radius: 8px;
    font-size: 0.95em;
    font-weight: bold;
    cursor: pointer;
  }
  .btn-ok { background: #2ecc71; color: #fff; }
  .btn-ok:hover { background: #27ae60; }
  .btn-ng { background: #e74c3c; color: #fff; }
  .btn-ng:hover { background: #c0392b; }
  .btn.active { box-shadow: 0 0 0 3px #fff; }
  .bottom-bar {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    background: #16213e;
    border-top: 2px solid #e74c3c;
    padding: 12px 20px;
    display: flex;
    justify-content: center;
    gap: 12px;
    z-index: 50;
  }
  .bottom-btn {
    padding: 12px 28px;
    border: none;
    border-radius: 8px;
    font-size: 1em;
    font-weight: bold;
    cursor: pointer;
  }
  .bottom-btn.primary { background: #2ecc71; color: #fff; }
  .bottom-btn.primary:disabled { background: #555; cursor: not-allowed; }
  .bottom-btn.danger { background: #e74c3c; color: #fff; }
  .ng-result {
    margin-top: 20px;
    padding: 20px;
    background: #2d1b1b;
    border: 2px solid #e74c3c;
    border-radius: 12px;
    display: none;
  }
  .ng-result h3 { color: #e74c3c; margin-bottom: 10px; }
  .ng-result pre {
    background: #1a1a2e;
    padding: 12px;
    border-radius: 8px;
    color: #e8a0a0;
    white-space: pre-wrap;
    line-height: 1.8;
  }
</style>
</head>
<body>
  <div class="header">
    <h1>画像方向チェック - ${prefix}</h1>
    <p>ショート動画（9:16）${imageFiles.length}枚の画像方向を確認</p>
  </div>

  <div class="warning">
    <strong>Gemini 3 Pro コンテンツ回転問題</strong><br>
    9:16解像度で生成しても中身が90度回転することがあります（発生率15-20%）<br>
    <strong>sips/fileの解像度チェックでは検出不可</strong> — 各画像をOK/NGで判定してください
  </div>

  <div class="stats">
    全${imageFiles.length}枚 |
    <span class="ok" id="okCount">0</span>枚 OK |
    <span class="ng" id="ngCount">0</span>枚 NG |
    <span class="uc" id="ucCount">${imageFiles.length}</span>枚 未チェック
  </div>

  <div class="grid">
${imageFiles.map(file => {
  const id = file.replace(".png", "");
  return `    <div class="card" id="card-${id}" data-file="${file}" data-status="">
      <div class="card-img">
        <img src="${imgRelPath}/${file}" alt="${id}" loading="lazy">
        <span class="card-label">${id}</span>
        <span class="card-badge" id="badge-${id}"></span>
      </div>
      <div class="card-actions">
        <button class="btn btn-ok" onclick="mark('${id}','ok')">OK 正立</button>
        <button class="btn btn-ng" onclick="mark('${id}','ng')">NG 回転</button>
      </div>
    </div>`;
}).join("\n")}
  </div>

  <div class="ng-result" id="ngResult">
    <h3>NG画像 — 再生成コマンド</h3>
    <pre id="ngCommands"></pre>
  </div>

  <div class="bottom-bar">
    <button class="bottom-btn danger" onclick="markAllOk()">全てOKにする</button>
    <button class="bottom-btn primary" id="finishBtn" disabled onclick="finish()">
      全画像をチェックしてください
    </button>
  </div>

<script>
const total = ${imageFiles.length};
const results = {};

function mark(id, status) {
  results[id] = status;
  const card = document.getElementById('card-' + id);
  const badge = document.getElementById('badge-' + id);
  card.classList.remove('ok', 'ng');
  card.classList.add(status);
  card.dataset.status = status;
  badge.textContent = status === 'ok' ? '\\u2705' : '\\u274C';
  // highlight active button
  const btns = card.querySelectorAll('.btn');
  btns.forEach(b => b.classList.remove('active'));
  btns[status === 'ok' ? 0 : 1].classList.add('active');
  updateStats();
}

function markAllOk() {
  document.querySelectorAll('.card').forEach(card => {
    const id = card.id.replace('card-', '');
    if (!results[id]) mark(id, 'ok');
  });
}

function updateStats() {
  const ok = Object.values(results).filter(v => v === 'ok').length;
  const ng = Object.values(results).filter(v => v === 'ng').length;
  const uc = total - ok - ng;
  document.getElementById('okCount').textContent = ok;
  document.getElementById('ngCount').textContent = ng;
  document.getElementById('ucCount').textContent = uc;

  const btn = document.getElementById('finishBtn');
  if (uc === 0) {
    btn.disabled = false;
    btn.textContent = ng > 0
      ? '\\u274C NG ' + ng + '枚 — 再生成コマンドを表示'
      : '\\u2705 全画像OK — 次のステップへ';
  } else {
    btn.disabled = true;
    btn.textContent = '残り ' + uc + ' 枚をチェックしてください';
  }
}

function finish() {
  const ngFiles = Object.entries(results).filter(([_,v]) => v === 'ng').map(([k]) => k);
  if (ngFiles.length === 0) {
    alert('\\u2705 全画像OK! プレビューHTML生成に進めます。');
    return;
  }
  const el = document.getElementById('ngResult');
  el.style.display = 'block';
  const cmds = ngFiles.map(f => 'rm -f public/generated/' + f + '.png').join('\\n');
  document.getElementById('ngCommands').textContent =
    '# NG画像を削除\\n' + cmds + '\\n\\n# 再生成\\nnpm run image\\n\\n# 再チェック\\nnpm run check:orientation ${prefix}';
  el.scrollIntoView({ behavior: 'smooth' });
}
</script>
</body>
</html>`;

const outDir = path.join(process.cwd(), "out");
if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const outputPath = path.join(outDir, `check-orientation-${prefix}.html`);
fs.writeFileSync(outputPath, html);

console.log(`\n✅ チェックHTML生成完了: out/check-orientation-${prefix}.html`);
console.log(`🔗 URL: http://localhost:8890/check-orientation-${prefix}.html`);
console.log(`\n🔴🔴🔴 ブロッキングステップ: 全画像をOK/NGで判定するまでプレビューHTML生成に進まないでください`);
