// 本地静态服务器（零依赖，Node >= 16）
// 用法: node server.js [端口]   默认 8080，然后浏览器打开 http://localhost:8080/
// 建议用手机模式（iPhone 视口）访问，原站要求 UA 中含 "Version/NN"（两位数字）
//
// 除静态文件外，还提供 5 个后端 API 的透明代理：
//   /check/  /gets/  /find/  /getWxTitle/  /getLinkHtml/   →  https://itakeo.com/wx/<同名>/?<原样查询串>
// 原站服务端校验 Origin 必须为 https://itakeo.com（否则返回 "error"/"非法来源"），浏览器无法伪造该头，
// 因此由本服务代为请求并改写 Origin/Referer，使镜像的联网功能（校正、激活码、链接标题/内容获取）与原站一致。
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const PORT = Number(process.argv[2]) || 8080;
const UPSTREAM = 'https://itakeo.com/wx/';
const API_RE = /\/(check|gets|find|getWxTitle|getLinkHtml)\/$/;   // 按路径末段匹配，镜像放在子路径下也可用
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ttf': 'font/ttf', '.woff': 'font/woff', '.woff2': 'font/woff2',
};

// 透明代理：转发到 itakeo.com，改写 Origin/Referer，原样回传状态码/内容类型/正文
function proxy(req, res, urlPath) {
  const api = urlPath.match(API_RE)[1];
  const query = new URL(req.url, 'http://x').search || '';
  const headers = {
    'Origin': 'https://itakeo.com',
    'Referer': 'https://itakeo.com/wx/',
    'Accept': req.headers['accept'] || '*/*',
    'Accept-Language': req.headers['accept-language'] || 'zh-CN,zh;q=0.9',
    'Accept-Encoding': 'identity',          // 不压缩，正文原样回传
  };
  for (const h of ['user-agent', 'content-type', 'content-length']) if (req.headers[h]) headers[h] = req.headers[h];
  const up = https.request({ host: 'itakeo.com', port: 443, method: req.method, path: UPSTREAM + api + '/' + query, headers, timeout: 20000 }, r => {
    const out = { 'Cache-Control': 'no-store' };
    for (const h of ['content-type', 'content-encoding', 'content-length']) if (r.headers[h]) out[h] = r.headers[h];
    res.writeHead(r.statusCode || 502, out);
    r.on('error', () => res.destroy());      // 上游中途断开：结束响应，不让 error 冒泡崩溃进程
    r.pipe(res);
  });
  up.on('timeout', () => up.destroy(new Error('timeout')));
  up.on('error', () => { if (!res.headersSent) res.writeHead(502, { 'Content-Type': 'text/html; charset=UTF-8' }); res.end('error'); });
  res.on('close', () => { if (!res.writableEnded) up.destroy(); });   // 客户端中断时释放上游连接
  req.pipe(up);
}

const server = http.createServer((req, res) => {
  let urlPath;
  try { urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (API_RE.test(urlPath)) return proxy(req, res, urlPath);
  if (urlPath.endsWith('/')) urlPath += 'index.html';
  const file = path.normalize(path.join(ROOT, urlPath));
  // 必须是 ROOT 本身或 ROOT 的子路径（不能只用 startsWith(ROOT)：那会放行 itakeo-wx-build 这类同前缀的兄弟目录）
  if (file !== ROOT && !file.startsWith(ROOT + path.sep)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('404 Not Found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).on('error', () => res.destroy()).pipe(res);   // 读文件出错：结束响应而不是崩溃
  });
});

server.on('error', e => {
  if (e.code === 'EADDRINUSE') console.error(`端口 ${PORT} 已被占用，请换一个端口：node server.js ${PORT + 1}`);
  else console.error(e);
  process.exit(1);
});
server.listen(PORT, () => {
  console.log(`itakeo-wx mirror running at http://localhost:${PORT}/  (root: ${ROOT})`);
  console.log(`API proxy: /check/ /gets/ /find/ /getWxTitle/ /getLinkHtml/  ->  ${UPSTREAM}`);
});
