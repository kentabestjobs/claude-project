import * as fs from "fs";
import * as path from "path";

interface Video {
  id: string;
  name: string;
  title: string;
  script: string;
  mp4: string | null;
  html: string | null;
  createdAt: string;
  duration: number | null;
  scenes: number | null;
  status: "completed" | "in_progress" | "draft";
}

interface VideoIndex {
  videos: Video[];
  nextId: number;
  lastUpdated: string;
}

const VIDEOS_PER_PAGE = 20;

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function getFileSize(filePath: string): number | null {
  try {
    const stats = fs.statSync(filePath);
    return stats.size;
  } catch {
    return null;
  }
}

function generateVideoCard(video: Video, isInProgress: boolean = false): string {
  const mp4Path = video.mp4 ? path.join(__dirname, "../out", video.mp4) : null;
  const size = mp4Path ? getFileSize(mp4Path) : null;
  const sizeStr = size ? formatFileSize(size) : "N/A";
  const htmlLink = video.html ? `href="${video.html}"` : `href="preview-${video.name}.html"`;
  const statusBadge = isInProgress ? '<div class="status-badge in-progress">制作中</div>' : '';

  return `
      <div class="video-card ${isInProgress ? 'in-progress' : ''}" data-id="${video.id}">
        <div class="video-thumbnail">
          ${video.mp4 ? `<video src="${video.mp4}" preload="metadata"></video>` : '<div class="no-video">レンダリング前</div>'}
          <div class="video-id">${video.id}</div>
          ${statusBadge}
          <div class="video-duration">${video.scenes ? video.scenes + "シーン" : "---"}</div>
        </div>
        <div class="video-info">
          <h3 class="video-title">${video.title}</h3>
          <div class="video-meta">
            <span class="video-date">${video.createdAt}</span>
            <span class="video-size">${sizeStr}</span>
          </div>
          <div class="video-actions">
            <a ${htmlLink} class="btn btn-primary">${isInProgress ? 'プレビュー' : '詳細'}</a>
            ${video.mp4 ? `<a href="${video.mp4}" download class="btn btn-secondary">DL</a>` : ''}
          </div>
        </div>
      </div>`;
}

function generateHTML(videos: Video[], currentPage: number, totalPages: number): string {
  const completedVideos = videos.filter((v) => v.status === "completed" && v.mp4);
  const inProgressVideos = videos.filter((v) => v.status === "in_progress");
  const startIdx = (currentPage - 1) * VIDEOS_PER_PAGE;
  const pageVideos = completedVideos.slice(startIdx, startIdx + VIDEOS_PER_PAGE);

  const videoCards = pageVideos.map((video) => generateVideoCard(video, false)).join("\n");
  const inProgressCards = inProgressVideos.map((video) => generateVideoCard(video, true)).join("\n");

  const pagination =
    totalPages > 1
      ? `
    <div class="pagination">
      ${currentPage > 1 ? `<a href="video-list-${currentPage - 1}.html" class="page-btn">&lt; 前へ</a>` : '<span class="page-btn disabled">&lt; 前へ</span>'}
      <span class="page-info">${currentPage} / ${totalPages}</span>
      ${currentPage < totalPages ? `<a href="video-list-${currentPage + 1}.html" class="page-btn">次へ &gt;</a>` : '<span class="page-btn disabled">次へ &gt;</span>'}
    </div>`
      : "";

  return `<!DOCTYPE html>
<html lang="ja">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>動画一覧 - Remotion Skills${totalPages > 1 ? ` (${currentPage}/${totalPages})` : ""}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: #0f0f0f;
      color: #fff;
      min-height: 100vh;
      padding: 20px;
    }

    .container {
      max-width: 1400px;
      margin: 0 auto;
    }

    header {
      text-align: center;
      padding: 40px 20px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 12px;
      margin-bottom: 40px;
    }

    header h1 {
      font-size: 2.5rem;
      margin-bottom: 10px;
    }

    header p {
      opacity: 0.9;
      font-size: 1.1rem;
    }

    .stats {
      display: flex;
      justify-content: center;
      gap: 40px;
      margin-top: 20px;
    }

    .stat {
      text-align: center;
    }

    .stat-value {
      font-size: 2rem;
      font-weight: bold;
    }

    .stat-label {
      font-size: 0.9rem;
      opacity: 0.8;
    }

    .video-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: 24px;
      margin-bottom: 40px;
    }

    .video-card {
      background: #1a1a1a;
      border-radius: 12px;
      overflow: hidden;
      transition: transform 0.2s, box-shadow 0.2s;
    }

    .video-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 40px rgba(102, 126, 234, 0.2);
    }

    .video-thumbnail {
      position: relative;
      aspect-ratio: 16/9;
      background: #000;
    }

    .video-thumbnail video {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .video-id {
      position: absolute;
      top: 10px;
      left: 10px;
      background: rgba(102, 126, 234, 0.9);
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: bold;
    }

    .video-duration {
      position: absolute;
      bottom: 10px;
      right: 10px;
      background: rgba(0, 0, 0, 0.8);
      padding: 4px 8px;
      border-radius: 4px;
      font-size: 0.8rem;
    }

    .video-info {
      padding: 16px;
    }

    .video-title {
      font-size: 1rem;
      margin-bottom: 10px;
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .video-meta {
      display: flex;
      gap: 12px;
      font-size: 0.85rem;
      color: #888;
      margin-bottom: 12px;
    }

    .video-actions {
      display: flex;
      gap: 8px;
    }

    .btn {
      padding: 8px 16px;
      border-radius: 6px;
      text-decoration: none;
      font-size: 0.85rem;
      font-weight: 500;
      transition: background 0.2s;
    }

    .btn-primary {
      background: #667eea;
      color: #fff;
    }

    .btn-primary:hover {
      background: #5a6fd6;
    }

    .btn-secondary {
      background: #333;
      color: #fff;
    }

    .btn-secondary:hover {
      background: #444;
    }

    .pagination {
      display: flex;
      justify-content: center;
      align-items: center;
      gap: 20px;
      padding: 20px;
    }

    .page-btn {
      padding: 10px 20px;
      background: #333;
      color: #fff;
      text-decoration: none;
      border-radius: 6px;
      transition: background 0.2s;
    }

    .page-btn:hover:not(.disabled) {
      background: #667eea;
    }

    .page-btn.disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }

    .page-info {
      font-size: 1rem;
      color: #888;
    }

    footer {
      text-align: center;
      padding: 40px;
      color: #666;
      font-size: 0.9rem;
    }

    .section-title {
      font-size: 1.5rem;
      margin: 30px 0 20px;
      padding-left: 10px;
      border-left: 4px solid #667eea;
    }

    .video-card.in-progress {
      border: 2px solid #f5a623;
    }

    .status-badge {
      position: absolute;
      top: 10px;
      right: 10px;
      padding: 4px 10px;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: bold;
    }

    .status-badge.in-progress {
      background: #f5a623;
      color: #000;
    }

    .no-video {
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 100%);
      color: #888;
      font-size: 0.9rem;
    }

    .in-progress-grid {
      margin-bottom: 40px;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Remotion Skills 動画一覧</h1>
      <p>AI動画完全制作システムで作成した動画</p>
      <div class="stats">
        <div class="stat">
          <div class="stat-value">${completedVideos.length}</div>
          <div class="stat-label">完成動画</div>
        </div>
        <div class="stat">
          <div class="stat-value">${videos.filter((v) => v.status === "in_progress").length}</div>
          <div class="stat-label">制作中</div>
        </div>
      </div>
    </header>

    ${inProgressCards ? `
    <h2 class="section-title">制作中</h2>
    <div class="video-grid in-progress-grid">
      ${inProgressCards}
    </div>
    ` : ''}

    <h2 class="section-title">完成動画</h2>
    <div class="video-grid">
      ${videoCards}
    </div>

    ${pagination}

    <footer>
      <p>Last updated: ${new Date().toISOString().split("T")[0]}</p>
    </footer>
  </div>

  <script>
    // サムネイルホバーで再生
    document.querySelectorAll('.video-thumbnail video').forEach(video => {
      video.addEventListener('mouseenter', () => video.play());
      video.addEventListener('mouseleave', () => { video.pause(); video.currentTime = 0; });
    });
  </script>
</body>
</html>`;
}

async function main() {
  const indexPath = path.join(__dirname, "../video-index.json");
  const outDir = path.join(__dirname, "../out");

  const indexData: VideoIndex = JSON.parse(fs.readFileSync(indexPath, "utf-8"));
  const completedVideos = indexData.videos.filter((v) => v.status === "completed" && v.mp4);
  const totalPages = Math.ceil(completedVideos.length / VIDEOS_PER_PAGE);

  console.log(`📹 動画一覧HTML生成開始`);
  console.log(`完成動画: ${completedVideos.length}件`);
  console.log(`総ページ数: ${totalPages}`);

  // 各ページを生成
  for (let page = 1; page <= totalPages; page++) {
    const html = generateHTML(indexData.videos, page, totalPages);
    const filename = page === 1 ? "video-list.html" : `video-list-${page}.html`;
    fs.writeFileSync(path.join(outDir, filename), html);
    console.log(`✅ ${filename} 生成完了`);
  }

  console.log(`\n🎉 動画一覧HTML生成完了`);
  console.log(`→ http://localhost:8890/video-list.html`);
}

main().catch(console.error);
