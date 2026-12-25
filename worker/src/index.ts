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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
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
