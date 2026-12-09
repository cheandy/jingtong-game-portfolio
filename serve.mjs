import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./dist', import.meta.url));
const port = Number(process.env.PORT ?? 4173);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.mjs': 'text/javascript; charset=utf-8', '.wasm': 'application/wasm',
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.xml': 'application/xml', '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2',
};
const server = createServer(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  let path;
  let pathname;
  let status = 200;
  try {
    pathname = new URL(req.url, 'http://127.0.0.1').pathname;
    path = resolve(root, '.' + decodeURIComponent(pathname));
    if (path !== root && !path.startsWith(root + sep)) throw new Error('Unsafe path');
    if ((await stat(path)).isDirectory()) {
      if (!pathname.endsWith('/')) {
        res.writeHead(308, { Location: pathname + '/' }).end();
        return;
      }
      path = join(path, 'index.html');
    }
    if (!(await stat(path)).isFile()) throw new Error('Not a file');
  } catch {
    status = 404;
    path = join(root, '404.html');
  }
  res.writeHead(status, {
    'Content-Type': types[extname(path)] ?? 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(path).on('error', () => res.end()).pipe(res);
});
await stat(join(root, 'index.html'));
server.listen(port, '127.0.0.1', () => console.log(`Local: http://127.0.0.1:${port}/`));
