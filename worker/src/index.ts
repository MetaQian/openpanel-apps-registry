export interface Env {
  CATALOG: KVNamespace;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8',
};

interface CatalogApp {
  key: string;
  name?: string;
  description?: string;
  category?: string;
}

async function loadCatalog(env: Env): Promise<{ version: number; generated_at: string; apps: CatalogApp[] } | null> {
  const raw = await env.CATALOG.get('catalog');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHome(catalog: { version: number; generated_at: string; apps: CatalogApp[] } | null): Response {
  const rows = (catalog?.apps ?? [])
    .map(
      (a) => `<tr>
        <td><code>${escapeHtml(a.key)}</code></td>
        <td>${escapeHtml(a.name ?? a.key)}</td>
        <td>${escapeHtml(a.category ?? '')}</td>
        <td>${escapeHtml(a.description ?? '')}</td>
        <td><a href="/api/apps/${encodeURIComponent(a.key)}">JSON</a></td>
      </tr>`,
    )
    .join('\n        ');
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenPanel 应用仓库</title>
<style>
  body { font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; margin: 0; background: #f6f7f9; color: #1f2329; }
  .wrap { max-width: 960px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .meta { color: #646a73; font-size: 13px; margin-bottom: 24px; }
  table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,.06); }
  th, td { text-align: left; padding: 10px 14px; font-size: 14px; border-bottom: 1px solid #e8eaed; }
  th { background: #f0f1f3; font-weight: 600; }
  tr:last-child td { border-bottom: none; }
  code { background: #f0f1f3; padding: 2px 6px; border-radius: 4px; font-size: 13px; }
  a { color: #3370ff; text-decoration: none; }
  .endpoints { margin-top: 28px; font-size: 13px; color: #646a73; }
  .endpoints code { margin-right: 8px; }
</style>
</head>
<body>
<div class="wrap">
  <h1>OpenPanel 应用仓库</h1>
  <div class="meta">catalog v${catalog?.version ?? 0} · 生成于 ${catalog?.generated_at ?? '-'} · 共 ${catalog?.apps.length ?? 0} 个应用</div>
  <table>
    <thead><tr><th>key</th><th>名称</th><th>分类</th><th>描述</th><th>详情</th></tr></thead>
    <tbody>
        ${rows || '<tr><td colspan="5">暂无数据</td></tr>'}
    </tbody>
  </table>
  <div class="endpoints">
    API：<a href="/api/apps">/api/apps</a> · <a href="/api/health">/api/health</a> · 详情 <code>/api/apps/&lt;key&gt;</code>
  </div>
</div>
</body>
</html>`;
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/' || url.pathname === '') {
      return renderHome(await loadCatalog(env));
    }

    if (url.pathname === '/api/health') {
      return new Response(JSON.stringify({ status: 'ok' }), { headers: CORS_HEADERS });
    }

    if (url.pathname === '/api/apps') {
      const catalog = await loadCatalog(env);
      if (!catalog) {
        return new Response(JSON.stringify({ error: 'catalog not synced' }), {
          status: 404,
          headers: CORS_HEADERS,
        });
      }
      return new Response(JSON.stringify(catalog), { headers: CORS_HEADERS });
    }

    const detail = url.pathname.match(/^\/api\/apps\/([a-z0-9-]+)$/);
    if (detail) {
      const catalog = await loadCatalog(env);
      const app = catalog?.apps.find((a) => a.key === detail[1]);
      if (!app) {
        return new Response(JSON.stringify({ error: 'app not found' }), {
          status: 404,
          headers: CORS_HEADERS,
        });
      }
      return new Response(JSON.stringify(app), { headers: CORS_HEADERS });
    }

    return new Response(
      JSON.stringify({ name: 'openpanel-apps-registry', docs: '/api/apps' }),
      { headers: CORS_HEADERS },
    );
  },
} satisfies ExportedHandler<Env>;
