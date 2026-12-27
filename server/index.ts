/**
 * 生产环境静态服务。
 * 用法：bun run start（需先执行 bun run build 生成 dist/）
 * 环境变量：PORT 监听端口（默认 3000），API_PREFIX 接口前缀（默认 /api）。
 */
declare const Bun: {
  env: Record<string, string | undefined>;
  serve(options: {
    port: number;
    fetch: (request: Request) => Response | Promise<Response>;
  }): { port: number; stop(force?: boolean): void };
  file(path: string): Blob & { exists(): Promise<boolean> };
};

const PORT = Number(Bun.env.PORT ?? '3000');
const API_PREFIX = normalizePrefix(Bun.env.API_PREFIX ?? '/api');
const STARTED_AT = Date.now();
const DIST_DIR = new URL('../dist/', import.meta.url).pathname;
const INDEX_FILE = `${DIST_DIR}index.html`;
const VERSION = '0.1.0';

function normalizePrefix(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed === '' || trimmed === '/') {
    return '';
  }
  return `/${trimmed.replace(/^\/+/, '').replace(/\/+$/, '')}`;
}

interface Envelope<T> {
  code: number;
  msg: string;
  data: T;
}

function json<T>(payload: Envelope<T>, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

async function serveStatic(pathname: string): Promise<Response> {
  const relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');
  const asset = Bun.file(`${DIST_DIR}${relative}`);
  if (await asset.exists()) {
    return new Response(asset);
  }
  const fallback = Bun.file(INDEX_FILE);
  if (await fallback.exists()) {
    return new Response(fallback);
  }
  return new Response('dist 尚未构建，请先执行 bun run build', {
    status: 404,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

const server = Bun.serve({
  port: PORT,
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === `${API_PREFIX}/health`) {
      return json({
        code: 0,
        msg: 'ok',
        data: {
          status: 'ok',
          uptimeSeconds: Math.round((Date.now() - STARTED_AT) / 1000),
          now: new Date().toISOString(),
          version: VERSION,
        },
      });
    }

    const inApiNamespace =
      url.pathname.startsWith('/api/') ||
      (API_PREFIX !== '' && url.pathname.startsWith(`${API_PREFIX}/`));
    if (inApiNamespace) {
      return json({ code: 404, msg: `接口不存在：${url.pathname}`, data: null }, 404);
    }

    return serveStatic(url.pathname);
  },
});

console.log(
  `[server] listening on http://localhost:${server.port} (static root: dist/, api prefix: ${API_PREFIX}/)`,
);
