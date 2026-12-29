import { ADMIN_HTML } from './admin-html';

export interface Env {
  CATALOG: KVNamespace;
  ADMIN_TOKEN?: string;
}

interface AppParam {
  key: string;
  label: string;
  kind: string;
  default?: string;
  options?: string[];
  required?: boolean;
  readonly?: boolean;
}

interface App {
  key: string;
  name: string;
  description?: string;
  category?: string;
  homepage?: string;
  keywords?: string[];
  image?: string;
  versions?: string[];
  params: AppParam[];
  compose: string;
  _managed?: boolean;
}

interface Catalog {
  version: number;
  generated_at: string;
  apps: App[];
  /** 分类列表（顺序即导航栏顺序），由 build-catalog 生成或管理后台维护 */
  categories?: string[];
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json; charset=utf-8',
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: CORS_HEADERS });
}

// ---------- 存储：基线 catalog + 动态 overrides ----------

async function loadBaseline(env: Env): Promise<Catalog | null> {
  const raw = await env.CATALOG.get('catalog');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Catalog;
  } catch {
    return null;
  }
}

async function loadOverrides(env: Env): Promise<Record<string, App>> {
  const raw = await env.CATALOG.get('overrides');
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, App>;
  } catch {
    return {};
  }
}

async function mergedCatalog(env: Env): Promise<Catalog | null> {
  const base = await loadBaseline(env);
  if (!base) return null;
  const overrides = await loadOverrides(env);
  const map = new Map<string, App>();
  for (const a of base.apps) map.set(a.key, a);
  for (const [key, app] of Object.entries(overrides)) {
    map.set(key, { ...app, _managed: true });
  }
  const apps = Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
  return { version: 2, generated_at: base.generated_at, apps };
}

async function findApp(env: Env, key: string): Promise<App | null> {
  const base = await loadBaseline(env);
  const overrides = await loadOverrides(env);
  if (overrides[key]) return { ...overrides[key], _managed: true };
  return base?.apps.find((a) => a.key === key) ?? null;
}

// ---------- 分类（导航栏顺序） ----------

const MAX_CATEGORY_LEN = 20;

function normalizeCategory(name: unknown): string | null {
  if (typeof name !== 'string') return null;
  const t = name.trim();
  if (!t || t.length > MAX_CATEGORY_LEN) return null;
  return t;
}

function parseCategoryList(raw: string | null): string[] | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return null;
    const out: string[] = [];
    for (const item of v) {
      const n = normalizeCategory(item);
      if (n && !out.includes(n)) out.push(n);
    }
    return out;
  } catch {
    return null;
  }
}

// 分类列表：优先 KV categories；缺失时按「基线 categories → 应用现有分类」推导（只读不写回）
async function loadCategories(env: Env): Promise<string[]> {
  const stored = parseCategoryList(await env.CATALOG.get('categories'));
  if (stored) return stored;
  const base = await loadBaseline(env);
  const overrides = await loadOverrides(env);
  const list: string[] = [];
  const push = (name: string | undefined) => {
    const n = normalizeCategory(name);
    if (n && !list.includes(n)) list.push(n);
  };
  for (const c of base?.categories ?? []) push(c);
  for (const a of base?.apps ?? []) push(a.category);
  for (const a of Object.values(overrides)) push(a.category);
  return list;
}

async function saveCategories(env: Env, list: string[]): Promise<void> {
  await env.CATALOG.put('categories', JSON.stringify(list));
}

// 应用写入遇到新分类时自动登记，保证分类列表始终是应用分类的超集
async function ensureCategory(env: Env, name: string): Promise<void> {
  const list = await loadCategories(env);
  if (!list.includes(name)) {
    list.push(name);
    await saveCategories(env, list);
  }
}

// 分类改名/删除时同步应用分类：动态应用直接改；内置应用物化为 overrides（转为动态管理）
async function migrateAppsCategory(env: Env, from: string, to: string | null): Promise<string[]> {
  const overrides = await loadOverrides(env);
  const base = await loadBaseline(env);
  const touched: string[] = [];
  for (const [key, app] of Object.entries(overrides)) {
    if ((app.category ?? '').trim() === from) {
      overrides[key] = { ...app, category: to ?? '' };
      touched.push(key);
    }
  }
  for (const app of base?.apps ?? []) {
    if (touched.includes(app.key)) continue;
    if ((app.category ?? '').trim() !== from) continue;
    const copy: App = { ...app };
    delete copy._managed;
    copy.category = to ?? '';
    overrides[copy.key] = copy;
    touched.push(copy.key);
  }
  if (touched.length) await env.CATALOG.put('overrides', JSON.stringify(overrides));
  return touched;
}

// 应用分类规范化；非法（非空但超长）时返回错误信息
function normalizeAppCategory(app: App): string | null {
  const raw = (app.category ?? '').trim();
  if (!raw) {
    app.category = '';
    return null;
  }
  const n = normalizeCategory(raw);
  if (!n) return '分类名称无效（非空且不超过 ' + MAX_CATEGORY_LEN + ' 字）';
  app.category = n;
  return null;
}

// ---------- 校验 ----------

function validateApp(app: unknown): string | null {
  if (!app || typeof app !== 'object') return '请求体必须是对象';
  const a = app as Partial<App>;
  if (!a.key || !/^[a-z0-9][a-z0-9-]*$/.test(a.key)) return 'key 必须是小写字母/数字/短横线';
  if (!a.name) return 'name 必填';
  if (!Array.isArray(a.params)) return 'params 必须是数组';
  for (const p of a.params) {
    if (!p.key || !p.label) return '每个参数需要 key 和 label';
  }
  if (typeof a.compose !== 'string' || !a.compose.trim()) return 'compose 必填';
  const defined = new Set(a.params.map((p) => p.key));
  for (const m of a.compose.matchAll(/\$\{([A-Z0-9_]+)\}/g)) {
    if (!defined.has(m[1]) && m[1] !== 'PORT_BIND') return 'compose 引用了未定义参数: ' + m[1];
  }
  if (a.versions !== undefined && !Array.isArray(a.versions)) return 'versions 必须是数组';
  return null;
}

// 优先用 Worker secret；没有 secret 时回退到 KV 中的 admin_token 键
async function checkAuthAsync(request: Request, env: Env): Promise<boolean> {
  let token = env.ADMIN_TOKEN;
  if (!token) {
    token = (await env.CATALOG.get('admin_token')) ?? undefined;
  }
  if (!token) return false;
  const auth = request.headers.get('Authorization') ?? '';
  return auth === `Bearer ${token}`;
}

// ---------- Docker Hub ----------

const MEM_CACHE = new Map<string, { ts: number; body: unknown }>();
const CACHE_TTL_MS = 300_000;

async function dhJson(url: string): Promise<unknown> {
  const hit = MEM_CACHE.get(url);
  if (hit && Date.now() - hit.ts < CACHE_TTL_MS) return hit.body;
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await fetch(url, { headers: { 'User-Agent': 'openpanel-apps-registry/1.0' } });
    if (r.status === 429 || r.status >= 500) {
      if (attempt === 0) {
        await new Promise((res) => setTimeout(res, 1500));
        continue;
      }
      throw new Error('docker hub 限流(' + r.status + ')，可稍后重试或手动填写');
    }
    if (!r.ok) throw new Error('docker hub http ' + r.status);
    const body = await r.json();
    if (MEM_CACHE.size > 200) MEM_CACHE.clear();
    MEM_CACHE.set(url, { ts: Date.now(), body });
    return body;
  }
  throw new Error('docker hub unreachable');
}

function normalizeRepo(input: string): string {
  const t = input.trim().replace(/^https?:\/\/hub\.docker\.com\//, '');
  return t.includes('/') ? t : 'library/' + t;
}

interface DhTag {
  name: string;
  updated: string;
}

async function dhRepoInfoLive(repo: string): Promise<Record<string, unknown>> {
  const parts = repo.split('/');
  const ns = parts[0];
  const name = parts[1];
  const info = (await dhJson(`https://hub.docker.com/v2/repositories/${ns}/${name}/`)) as Record<
    string,
    unknown
  >;
  const tagsResp = (await dhJson(
    `https://hub.docker.com/v2/repositories/${ns}/${name}/tags?page_size=30`,
  )) as { results?: Array<{ name?: string; last_updated?: string }> };
  const tags: DhTag[] = (tagsResp.results ?? [])
    .filter((t) => t.name)
    .map((t) => ({ name: t.name as string, updated: t.last_updated ?? '' }));
  return {
    repo,
    name,
    namespace: ns,
    official: ns === 'library',
    description: (info.description as string) ?? '',
    pulls: (info.pull_count as number) ?? 0,
    stars: (info.star_count as number) ?? 0,
    updated: (info.last_updated as string) ?? '',
    tags,
  };
}

// KV 级缓存：Docker Hub 对 Cloudflare 出口 IP 限流时，回退到缓存（6 小时新鲜度）
interface DhStore {
  [repo: string]: { ts: number; info: Record<string, unknown> };
}
const DH_KV_TTL_MS = 6 * 3600_000;

async function dhRepoInfo(env: Env, repo: string): Promise<Record<string, unknown>> {
  const memKey = 'repo:' + repo;
  const mem = MEM_CACHE.get(memKey);
  if (mem && Date.now() - (mem as { ts: number }).ts < 300_000) {
    return (mem as { body: Record<string, unknown> }).body;
  }
  let store: DhStore = {};
  try {
    store = JSON.parse((await env.CATALOG.get('dh-cache')) ?? '{}') as DhStore;
  } catch {
    store = {};
  }
  const entry = store[repo];
  if (entry && Date.now() - entry.ts < DH_KV_TTL_MS) {
    MEM_CACHE.set(memKey, { ts: Date.now(), body: entry.info });
    return entry.info;
  }
  try {
    const info = await dhRepoInfoLive(repo);
    store[repo] = { ts: Date.now(), info };
    await env.CATALOG.put('dh-cache', JSON.stringify(store));
    MEM_CACHE.set(memKey, { ts: Date.now(), body: info });
    return info;
  } catch (e) {
    if (entry) return entry.info;
    throw e;
  }
}

// ---------- 页面 ----------

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderHome(catalog: Catalog | null, categories: string[] = []): Response {
  const apps = catalog?.apps ?? [];
  const counts = new Map<string, number>();
  let emptyCount = 0;
  for (const a of apps) {
    const c = (a.category ?? '').trim();
    if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
    else emptyCount += 1;
  }
  // 分类导航条：全部 + 有应用的分类（按分类顺序）+ 其他（未分类）
  const catButtons = [
    '<button class="active" data-cat="">全部<span>' + apps.length + '</span></button>',
  ];
  for (const c of categories) {
    const n = counts.get(c) ?? 0;
    if (!n) continue;
    catButtons.push(
      '<button data-cat="' + escapeHtml(c) + '">' + escapeHtml(c) + '<span>' + n + '</span></button>',
    );
  }
  if (emptyCount > 0) {
    catButtons.push('<button data-cat="__none__">其他<span>' + emptyCount + '</span></button>');
  }
  const rows = apps
    .map((a) => {
      const vs = a.versions ?? [];
      const shown = vs.slice(0, 3);
      const vsHtml = vs.length
        ? shown.map((v) => '<span class="tag">' + escapeHtml(v) + '</span>').join('') +
          (vs.length > shown.length ? '<span class="tag more">+' + (vs.length - shown.length) + '</span>' : '')
        : '<span class="dim">—</span>';
      return '<tr data-category="' + escapeHtml((a.category ?? '').trim()) + '">\n        <td><code>' + escapeHtml(a.key) + '</code></td>\n        <td>' + escapeHtml(a.name ?? a.key) + '</td>\n        <td>' + escapeHtml(a.category ?? '') + '</td>\n        <td>' + escapeHtml(a.image ?? '—') + '</td>\n        <td>' + vsHtml + '</td>\n        <td>' + escapeHtml(a.description ?? '') + '</td>\n        <td><a href="/api/apps/' + encodeURIComponent(a.key) + '">JSON</a></td>\n      </tr>';
    })
    .join('\n        ');
  const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenPanel 应用仓库</title>
<style>
  body { font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; margin: 0; background: #f6f7f9; color: #1f2329; }
  .wrap { max-width: 1020px; margin: 0 auto; padding: 32px 20px 64px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  .meta { color: #646a73; font-size: 13px; margin-bottom: 24px; }
  .meta a { color: #3370ff; text-decoration: none; margin-left: 8px; }
  table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,.06); }
  th, td { text-align: left; padding: 10px 14px; font-size: 14px; border-bottom: 1px solid #e8eaed; }
  th { background: #f0f1f3; font-weight: 600; }
  tr:last-child td { border-bottom: none; }
  code { background: #f0f1f3; padding: 2px 6px; border-radius: 4px; font-size: 13px; }
  a { color: #3370ff; text-decoration: none; }
  .tag { display: inline-block; background: #eef1f6; color: #414d5e; border-radius: 4px; padding: 2px 8px; font-size: 12px; margin: 1px 4px 1px 0; white-space: nowrap; }
  .tag.more { background: #e2e6ff; color: #3370ff; }
  .dim { color: #8a919f; }
  .catnav { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 16px; }
  .catnav button { border: 1px solid #d0d3d6; background: #fff; border-radius: 16px; padding: 4px 14px; font-size: 13px; cursor: pointer; color: #1f2329; font-family: inherit; }
  .catnav button:hover { border-color: #3370ff; color: #3370ff; }
  .catnav button.active { background: #3370ff; border-color: #3370ff; color: #fff; }
  .catnav button span { opacity: .65; margin-left: 5px; font-size: 12px; }
  .endpoints { margin-top: 28px; font-size: 13px; color: #646a73; }
</style>
</head>
<body>
<div class="wrap">
  <h1>OpenPanel 应用仓库</h1>
  <div class="meta">catalog v${catalog?.version ?? 0} · 生成于 ${catalog?.generated_at ?? '-'} · 共 ${catalog?.apps.length ?? 0} 个应用<a href="/admin">管理后台 →</a></div>
  <div class="catnav" id="catnav">${catButtons.join('')}</div>
  <table>
    <thead><tr><th>key</th><th>名称</th><th>分类</th><th>仓库</th><th>版本</th><th>描述</th><th>详情</th></tr></thead>
    <tbody>
        ${rows || '<tr><td colspan="7">暂无数据</td></tr>'}
    </tbody>
  </table>
  <div class="endpoints">
    API：<a href="/api/apps">/api/apps</a> · <a href="/api/health">/api/health</a> · 版本 <code>/api/apps/&lt;key&gt;/versions</code> · Docker Hub <code>/api/dockerhub/search?q=</code>
  </div>
</div>
<script>
(function () {
  var nav = document.getElementById('catnav');
  if (!nav) return;
  nav.addEventListener('click', function (e) {
    var btn = e.target.closest('button');
    if (!btn) return;
    var btns = nav.querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('active', btns[i] === btn);
    var cat = btn.getAttribute('data-cat');
    var trs = document.querySelectorAll('tbody tr[data-category]');
    for (var j = 0; j < trs.length; j++) {
      var v = trs[j].getAttribute('data-category') || '';
      var show = cat === '' ? true : cat === '__none__' ? v === '' : v === cat;
      trs[j].style.display = show ? '' : 'none';
    }
  });
})();
</script>
</body>
</html>`;
  return new Response(html, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
  });
}

// ---------- 路由 ----------

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    try {
      if (url.pathname === '/' || url.pathname === '') {
        return renderHome(await mergedCatalog(env), await loadCategories(env));
      }
      if (url.pathname === '/admin') {
        return new Response(ADMIN_HTML, {
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' },
        });
      }

      if (url.pathname === '/api/health') {
        return json({ status: 'ok' });
      }

      if (url.pathname === '/api/apps') {
        if (request.method === 'GET') {
          const catalog = await mergedCatalog(env);
          if (!catalog) return json({ error: 'catalog not synced' }, 404);
          return json({ ...catalog, categories: await loadCategories(env) });
        }
        if (request.method === 'POST') {
          if (!(await checkAuthAsync(request, env))) return json({ error: 'unauthorized' }, 401);
          const body = (await request.json()) as Partial<App>;
          const err = validateApp(body);
          if (err) return json({ error: err }, 400);
          const overrides = await loadOverrides(env);
          const base = await loadBaseline(env);
          const key = body.key as string;
          if (overrides[key] || (base?.apps ?? []).some((a) => a.key === key)) {
            return json({ error: '应用 ' + key + ' 已存在' }, 409);
          }
          const app = { ...(body as App) };
          delete app._managed;
          const catErr = normalizeAppCategory(app);
          if (catErr) return json({ error: catErr }, 400);
          if (app.category) await ensureCategory(env, app.category);
          overrides[key] = app;
          await env.CATALOG.put('overrides', JSON.stringify(overrides));
          return json({ ok: true, key }, 201);
        }
      }

      // ---------- 分类管理（导航栏顺序；写操作需 ADMIN_TOKEN） ----------

      if (url.pathname === '/api/categories') {
        if (request.method === 'GET') {
          return json({ categories: await loadCategories(env) });
        }
        if (request.method === 'POST') {
          if (!(await checkAuthAsync(request, env))) return json({ error: 'unauthorized' }, 401);
          const body = (await request.json()) as { name?: unknown };
          const name = normalizeCategory(body.name);
          if (!name) {
            return json({ error: '分类名称必填且不超过 ' + MAX_CATEGORY_LEN + ' 字' }, 400);
          }
          const list = await loadCategories(env);
          if (list.includes(name)) return json({ error: '分类 ' + name + ' 已存在' }, 409);
          list.push(name);
          await saveCategories(env, list);
          return json({ ok: true, categories: list }, 201);
        }
        if (request.method === 'PATCH') {
          if (!(await checkAuthAsync(request, env))) return json({ error: 'unauthorized' }, 401);
          const body = (await request.json()) as { categories?: unknown };
          if (!Array.isArray(body.categories)) {
            return json({ error: 'categories 必须是数组' }, 400);
          }
          const next: string[] = [];
          for (const item of body.categories) {
            const n = normalizeCategory(item);
            if (!n) {
              return json({ error: '分类名称无效（非空且不超过 ' + MAX_CATEGORY_LEN + ' 字）' }, 400);
            }
            if (!next.includes(n)) next.push(n);
          }
          const current = await loadCategories(env);
          const sameMembers =
            current.length === next.length && current.every((c) => next.includes(c));
          if (!sameMembers) {
            return json({ error: '该接口仅用于调整顺序；添加 / 改名 / 删除请使用对应分类接口' }, 400);
          }
          await saveCategories(env, next);
          return json({ ok: true, categories: next });
        }
      }

      if (url.pathname === '/api/categories/rename' && request.method === 'POST') {
        if (!(await checkAuthAsync(request, env))) return json({ error: 'unauthorized' }, 401);
        const body = (await request.json()) as { from?: unknown; to?: unknown };
        const from = normalizeCategory(body.from);
        const to = normalizeCategory(body.to);
        if (!from || !to) {
          return json({ error: 'from / to 必填且不超过 ' + MAX_CATEGORY_LEN + ' 字' }, 400);
        }
        if (from === to) return json({ ok: true, moved: 0, keys: [] });
        const list = await loadCategories(env);
        if (!list.includes(from)) return json({ error: '分类 ' + from + ' 不存在' }, 404);
        const touched = await migrateAppsCategory(env, from, to);
        const next = list.filter((c) => c !== from);
        if (!next.includes(to)) {
          next.splice(Math.min(list.indexOf(from), next.length), 0, to);
        }
        await saveCategories(env, next);
        return json({ ok: true, moved: touched.length, keys: touched, categories: next });
      }

      const catDeleteMatch = url.pathname.match(/^\/api\/categories\/([^/]+)$/);
      if (catDeleteMatch && request.method === 'DELETE') {
        if (!(await checkAuthAsync(request, env))) return json({ error: 'unauthorized' }, 401);
        let rawName: string;
        try {
          rawName = decodeURIComponent(catDeleteMatch[1]);
        } catch {
          return json({ error: '分类名无效' }, 400);
        }
        const name = normalizeCategory(rawName);
        if (!name) return json({ error: '分类名无效' }, 400);
        const list = await loadCategories(env);
        if (!list.includes(name)) return json({ error: '分类 ' + name + ' 不存在' }, 404);
        const touched = await migrateAppsCategory(env, name, null);
        await saveCategories(env, list.filter((c) => c !== name));
        return json({ ok: true, moved: touched.length, keys: touched });
      }

      const versionsMatch = url.pathname.match(/^\/api\/apps\/([a-z0-9-]+)\/versions$/);
      if (versionsMatch && request.method === 'GET') {
        const app = await findApp(env, versionsMatch[1]);
        if (!app) return json({ error: 'app not found' }, 404);
        const staticVersions = app.versions ?? [];
        let remote: DhTag[] = [];
        if (app.image) {
          try {
            remote = (await dhRepoInfo(env, normalizeRepo(app.image))).tags as DhTag[];
          } catch {
            remote = [];
          }
        }
        const merged = Array.from(new Set([...staticVersions, ...remote.map((t) => t.name)]));
        return json({ key: app.key, static: staticVersions, remote, merged });
      }

      const detail = url.pathname.match(/^\/api\/apps\/([a-z0-9-]+)$/);
      if (detail) {
        if (request.method === 'GET') {
          const app = await findApp(env, detail[1]);
          if (!app) return json({ error: 'app not found' }, 404);
          return json(app);
        }
        if (request.method === 'PATCH') {
          if (!(await checkAuthAsync(request, env))) return json({ error: 'unauthorized' }, 401);
          const base = await findApp(env, detail[1]);
          if (!base) return json({ error: 'app not found' }, 404);
          const body = (await request.json()) as Partial<App>;
          const mergedApp: App = {
            ...base,
            name: body.name ?? base.name,
            description: body.description ?? base.description,
            category: body.category ?? base.category,
            homepage: body.homepage ?? base.homepage,
            image: body.image ?? base.image,
            versions: body.versions ?? base.versions,
            params: body.params ?? base.params,
            compose: body.compose ?? base.compose,
          };
          const err = validateApp(mergedApp);
          if (err) return json({ error: err }, 400);
          const catErr = normalizeAppCategory(mergedApp);
          if (catErr) return json({ error: catErr }, 400);
          if (mergedApp.category) await ensureCategory(env, mergedApp.category);
          const overrides = await loadOverrides(env);
          overrides[detail[1]] = mergedApp;
          await env.CATALOG.put('overrides', JSON.stringify(overrides));
          return json({ ok: true, key: detail[1] });
        }
      }

      if (url.pathname === '/api/dockerhub/search' && request.method === 'GET') {
        const q = url.searchParams.get('q') ?? '';
        if (!q) return json({ error: 'q 必填' }, 400);
        const resp = (await dhJson(
          'https://hub.docker.com/v2/search/repositories/?query=' +
            encodeURIComponent(q) +
            '&page_size=15',
        )) as { results?: Array<Record<string, unknown>> };
        const results = (resp.results ?? []).map((r) => {
          const user = (r.user as string) ?? '';
          const repoName = (r.repo_name as string) ?? '';
          return {
            repo: user ? user + '/' + repoName : repoName,
            name: repoName,
            description: (r.short_description as string) ?? (r.description as string) ?? '',
            official: user === 'library' || r.official === true,
            stars: (r.star_count as number) ?? 0,
            pulls: (r.pull_count as number) ?? 0,
          };
        });
        return json({ results });
      }

      const repoMatch = url.pathname.match(/^\/api\/dockerhub\/repo\/([^/]+)\/([^/]+)$/);
      if (repoMatch && request.method === 'GET') {
        try {
          return json(await dhRepoInfo(env, repoMatch[1] + '/' + repoMatch[2]));
        } catch (e) {
          return json({ error: (e as Error).message }, 502);
        }
      }

      return json({ name: 'openpanel-apps-registry', docs: '/api/apps', admin: '/admin' });
    } catch (e) {
      return json({ error: (e as Error).message }, 500);
    }
  },
} satisfies ExportedHandler<Env>;
