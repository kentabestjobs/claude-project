<?php
$token = preg_replace('/[^a-zA-Z0-9]/', '', $_GET['token'] ?? '');
if (!$token) { http_response_code(404); exit('Not Found'); }

$data_file = __DIR__ . '/data/articles.json';
$articles = file_exists($data_file) ? (json_decode(file_get_contents($data_file), true) ?: []) : [];

$article = null;
foreach ($articles as $a) {
    if (($a['previewToken'] ?? '') === $token) { $article = $a; break; }
}
if (!$article) { http_response_code(404); exit('プレビューURLが無効です'); }

$authors_file = __DIR__ . '/data/authors.json';
$authors = file_exists($authors_file) ? (json_decode(file_get_contents($authors_file), true) ?: []) : [];
$author = null;
foreach ($authors as $a) {
    if ($a['id'] === ($article['authorId'] ?? '')) { $author = $a; break; }
}

function fmt_date($iso) {
    return (new DateTime($iso))->format('Y年n月j日');
}

$title   = htmlspecialchars($article['title']);
$excerpt = htmlspecialchars($article['excerpt'] ?? '');
$cat     = htmlspecialchars($article['category'] ?? '');
$date    = fmt_date($article['publishedAt']);
$body    = $article['body'];
$cover   = htmlspecialchars($article['coverImage'] ?? '');
$status  = $article['status'] === 'published' ? '公開中' : '下書き';

$base_url   = ((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http') . '://' . $_SERVER['HTTP_HOST'];
$script_dir = dirname($_SERVER['REQUEST_URI']); // /backnumber
$logo_url   = $base_url . $script_dir . '/assets/logo/logo.png';
$makoto_url = $base_url . $script_dir . '/assets/logo/makoto.png';
$custom_css = $script_dir . '/public/custom.css';

$cat_html     = $cat ? "<span class=\"article-category\">{$cat}</span>" : '';
$excerpt_html = $excerpt ? "<p class=\"article-excerpt\">{$excerpt}</p>" : '';
$cover_html   = $cover ? "<img class=\"cover-image\" src=\"{$cover}\" alt=\"{$title}\">" : '';

// 連載の過去記事リスト（プレビューは下書き含む全記事から取得）
$recap_html = '';
if (!empty($article['seriesId']) && !empty($article['seriesOrder'])) {
    $series_file = __DIR__ . '/data/series.json';
    $all_series  = file_exists($series_file) ? (json_decode(file_get_contents($series_file), true) ?: []) : [];
    $series_info = null;
    foreach ($all_series as $s) {
        if ($s['id'] === $article['seriesId']) { $series_info = $s; break; }
    }
    if ($series_info) {
        $current_order = (int)$article['seriesOrder'];
        $past = [];
        foreach ($articles as $a) {
            if (($a['seriesId'] ?? '') === $article['seriesId']
                && (int)($a['seriesOrder'] ?? 0) < $current_order) {
                $past[] = $a;
            }
        }
        usort($past, fn($a, $b) => (int)$a['seriesOrder'] - (int)$b['seriesOrder']);
        if (!empty($past)) {
            $st    = htmlspecialchars($series_info['title']);
            $total = (int)($series_info['totalCount'] ?? 0);
            $items = '';
            foreach ($past as $p) {
                $pt    = htmlspecialchars($p['title']);
                $po    = (int)$p['seriesOrder'];
                $pslug = htmlspecialchars($p['slug'] ?? $p['id']);
                $purl  = $script_dir . '/gen/' . $pslug;
                $items .= "<li><a href=\"{$purl}\">{$pt}</a></li>\n";
            }
            $recap_html = <<<HTML
<div class="series-recap">
  <div class="series-recap-series">{$st}（全{$total}回）</div>
  <div class="series-recap-label">これまでの記事はこちら！</div>
  <ul class="series-recap-list">{$items}</ul>
</div>
HTML;
        }
    }
}
$author_html  = '';
if ($author) {
    $aname = htmlspecialchars($author['name']);
    $author_html = <<<HTML
<div class="article-author">
  <img src="{$makoto_url}" alt="{$aname}">
  <div>
    <div class="article-author-name">{$aname}</div>
    <div class="article-author-title">元金融関連会社リサーチャー／マネーヒーローズ編集長</div>
  </div>
</div>
HTML;
}
?><!DOCTYPE html>
<html lang="ja">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>[プレビュー] <?= $title ?> | マネーヒーローズ</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="<?= $custom_css ?>?v=<?= time() ?>">
<style>
*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
:root {
  --blue: #0C6FD4; --blue-dark: #0955A8; --blue-light: #EBF3FC;
  --white: #fff; --text: #111; --text-mid: #555; --text-light: #999;
  --border: #e5e5e5; --sans: 'Noto Sans JP', sans-serif;
}
html { scroll-behavior: smooth; }
body { background: #fff; color: var(--text); font-family: var(--sans); line-height: 1.9; font-size: 16px; }

/* ── PREVIEW BAR ── */
.preview-bar {
  position: sticky; top: 0; z-index: 9999;
  background: #1e1e2e; color: #cdd6f4;
  font-size: 0.8rem; padding: 0.55rem 1.4rem;
  display: flex; align-items: center; gap: 1rem; flex-wrap: wrap;
  border-bottom: 2px solid #E63946;
}
.preview-bar .badge { background: #E63946; color: #fff; padding: 0.15rem 0.6rem; border-radius: 4px; font-weight: 700; font-size: 0.7rem; letter-spacing: 0.05em; flex-shrink: 0; }
.preview-bar .meta { opacity: 0.6; }
.preview-bar .actions { margin-left: auto; display: flex; gap: 0.5rem; }
.preview-bar button { background: #3a3a5c; border: none; color: #cdd6f4; padding: 0.3rem 0.9rem; border-radius: 4px; cursor: pointer; font-size: 0.78rem; }
.preview-bar button:hover { background: #555; }

/* ── HEADER ── */
.site-header { background: #fff; border-bottom: 1px solid var(--border); }
.header-inner { max-width: 900px; margin: 0 auto; padding: 0 2rem; display: flex; align-items: center; height: 56px; }
.site-logo img { height: 30px; width: auto; }

/* ── ARTICLE HEADER ── */
.article-header { background: #fff; padding: 3rem 2rem 2.5rem; border-bottom: 1px solid var(--border); }
.article-header-inner { max-width: 720px; margin: 0 auto; }
.article-meta-top { display: flex; align-items: center; gap: 0.8rem; margin-bottom: 1.2rem; flex-wrap: wrap; }
.article-category { font-size: 0.72rem; color: var(--blue); font-weight: 700; background: var(--blue-light); padding: 0.2rem 0.7rem; border-radius: 4px; }
.article-date { font-size: 0.82rem; color: var(--text-light); }
.article-title { font-size: clamp(1.5rem, 3.5vw, 2.2rem); font-weight: 700; color: var(--text); line-height: 1.5; margin-bottom: 1rem; }
.article-excerpt { font-size: 0.95rem; color: var(--text-mid); line-height: 1.8; max-width: 540px; }
.article-author { display: flex; align-items: center; gap: 0.8rem; margin-top: 1.8rem; padding-top: 1.2rem; border-top: 1px solid var(--border); }
.article-author img { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; }
.article-author-name { font-size: 0.88rem; color: var(--text); font-weight: 500; }
.article-author-title { font-size: 0.75rem; color: var(--text-light); margin-top: 0.1rem; }

/* ── ARTICLE BODY ── */
.article-container { max-width: 720px; margin: 0 auto; padding: 3rem 2rem 5rem; }
.cover-image { width: 100%; border-radius: 6px; margin-bottom: 2.5rem; display: block; }
.article-body { font-size: 1rem; line-height: 1.9; color: var(--text); }
.article-body h2 { font-size: 1.2rem; font-weight: 700; padding: 0.6rem 1rem; background: var(--blue-light); border-left: 4px solid var(--blue); border-radius: 0 4px 4px 0; margin: 2.8rem 0 0.8rem; line-height: 1.5; }
.article-body h3 { font-size: 1.05rem; font-weight: 700; color: var(--blue-dark); margin: 2rem 0 0.6rem; }
.article-body p { margin-bottom: 1.4rem; }
.article-body p:has(> br:only-child) { display: none; }
.article-body ul, .article-body ol { margin: 1rem 0 1.5rem 1.5rem; }
.article-body li { margin-bottom: 0.5rem; }
.article-body strong { font-weight: 700; color: var(--text); }
.article-body em { font-style: italic; color: var(--text-mid); }
.article-body a { color: var(--blue); text-decoration: underline; }
.article-body blockquote { border-left: 4px solid var(--blue); padding: 0.8rem 1.2rem; margin: 1.5rem 0; background: var(--blue-light); border-radius: 0 6px 6px 0; color: var(--text-mid); }
.article-body img { max-width: 100%; border-radius: 6px; margin: 1.5rem 0; }
.article-body hr { border: none; border-top: 1px solid var(--border); margin: 3rem 0; }
.article-body mark[data-hm] { color: inherit; }

/* ── SERIES RECAP ── */
.series-recap { background: #f8f8f8; border-left: 3px solid var(--blue); padding: 1.2rem 1.5rem; margin-bottom: 2rem; }
.series-recap-series { font-size: 0.75rem; font-weight: 700; color: var(--blue); margin-bottom: 0.45rem; }
.series-recap-label { font-size: 0.92rem; font-weight: 700; color: var(--text); margin-bottom: 0.75rem; }
.series-recap-list { list-style: none; display: flex; flex-direction: column; gap: 0.35rem; }
.series-recap-list li a { font-size: 0.85rem; color: var(--blue); text-decoration: none; display: flex; gap: 0.35rem; align-items: baseline; line-height: 1.6; }
.series-recap-list li a::before { content: '›'; flex-shrink: 0; }
.series-recap-list li a:hover { text-decoration: underline; }

/* ── FOOTER ── */
.site-footer { background: #111; color: rgba(255,255,255,0.4); text-align: center; padding: 2rem; font-size: 0.8rem; }
.site-footer strong { color: rgba(255,255,255,0.75); font-weight: 700; display: block; margin-bottom: 0.25rem; font-size: 0.88rem; }

/* ── RESPONSIVE ── */
@media (max-width: 600px) {
  .header-inner { padding: 0 1rem; height: 48px; }
  .site-logo img { height: 26px; }
  .article-header { padding: 2rem 1.2rem 1.8rem; }
  .article-title { font-size: clamp(1.3rem, 6vw, 1.8rem); }
  .article-container { padding: 1.5rem 1.2rem 3rem; }
  .article-body { font-size: 0.9rem; }
  .article-body h2 { font-size: 1rem; }
}
</style>
</head>
<body>

<div class="preview-bar">
  <span class="badge">プレビュー</span>
  <span class="meta">ステータス: <?= $status ?> / 公開日: <?= $date ?></span>
  <div class="actions">
    <button onclick="window.close()">閉じる</button>
  </div>
</div>

<header class="site-header">
  <div class="header-inner">
    <a href="#" class="site-logo">
      <img src="<?= $logo_url ?>" alt="マネーヒーローズ">
    </a>
  </div>
</header>

<div class="article-header">
  <div class="article-header-inner">
    <div class="article-meta-top">
      <?= $cat_html ?>
      <span class="article-date"><?= $date ?></span>
    </div>
    <h1 class="article-title"><?= $title ?></h1>
    <?= $excerpt_html ?>
    <?= $author_html ?>
  </div>
</div>

<div class="article-container">
  <?= $cover_html ?>
  <?= $recap_html ?>
  <div class="article-body"><?= $body ?></div>
</div>

<footer class="site-footer">
  <strong>マネーヒーローズ</strong>
  &copy; <?= date('Y') ?> MoneyHeroes. All rights reserved.
</footer>

</body>
</html>
