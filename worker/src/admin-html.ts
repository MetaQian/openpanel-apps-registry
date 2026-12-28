export const ADMIN_HTML = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenPanel 应用仓库 · 管理</title>
<style>
  body { font-family: -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif; margin: 0; background: #f6f7f9; color: #1f2329; }
  .wrap { max-width: 1080px; margin: 0 auto; padding: 28px 20px 64px; }
  h1 { font-size: 20px; margin: 0 0 16px; }
  h2 { font-size: 16px; margin: 0 0 12px; }
  h3 { font-size: 14px; margin: 18px 0 8px; }
  .panel { background: #fff; border-radius: 8px; padding: 18px; box-shadow: 0 1px 2px rgba(0,0,0,.06); margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 1px 2px rgba(0,0,0,.06); }
  th, td { text-align: left; padding: 9px 12px; font-size: 13px; border-bottom: 1px solid #e8eaed; vertical-align: top; }
  th { background: #f0f1f3; font-weight: 600; }
  tr:last-child td { border-bottom: none; }
  code { background: #f0f1f3; padding: 2px 6px; border-radius: 4px; font-size: 12px; }
  button { font-size: 13px; padding: 6px 14px; border-radius: 6px; border: 1px solid #d0d3d6; background: #fff; cursor: pointer; }
  button.primary { background: #3370ff; border-color: #3370ff; color: #fff; }
  button.danger { color: #d83931; }
  button:hover { opacity: .85; }
  input, select, textarea { font-size: 13px; padding: 6px 8px; border: 1px solid #d0d3d6; border-radius: 6px; box-sizing: border-box; font-family: inherit; }
  input:focus, select:focus, textarea:focus { outline: 1px solid #3370ff; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 14px; }
  .grid label, .row label { font-size: 12px; color: #646a73; display: block; margin-bottom: 4px; }
  .row { display: flex; gap: 8px; align-items: end; margin-bottom: 10px; }
  .row > div { flex: 1; }
  input.wide { width: 100%; }
  textarea { width: 100%; min-height: 150px; font-family: ui-monospace, monospace; font-size: 12px; }
  .muted { color: #646a73; font-size: 12px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
  .chip { background: #f0f1f3; border-radius: 12px; padding: 3px 10px; font-size: 12px; cursor: pointer; }
  .chip:hover { background: #e2e6ff; }
  .tag { display: inline-block; background: #eef1f6; color: #414d5e; border-radius: 4px; padding: 2px 8px; font-size: 12px; margin: 1px 4px 1px 0; white-space: nowrap; }
  .tag.more { background: #e2e6ff; color: #3370ff; }
  .tag.remove { cursor: pointer; }
  .tag.remove:hover { background: #ffeceb; color: #d83931; }
  .dim { color: #8a919f; }
  .toolbar { display: flex; gap: 10px; align-items: center; margin-bottom: 14px; }
  #msg { margin-top: 10px; }
  #msg.err { color: #d83931; }
  #msg.ok { color: #2ea121; }
  .param-table td { padding: 6px 8px; }
  .param-table input, .param-table select { width: 100%; }
  [hidden] { display: none !important; }
</style>
</head>
<body>
<div class="wrap">
  <h1>OpenPanel 应用仓库 · 管理</h1>

  <div id="login" class="panel">
    <div class="row">
      <div><label>管理令牌</label><input id="token" type="password" class="wide" placeholder="ADMIN_TOKEN"></div>
      <button id="loginBtn" class="primary">进入</button>
    </div>
    <div class="muted">令牌用于新增 / 修改软件信息，仅保存在当前浏览器会话。</div>
  </div>

  <div id="main" hidden>
    <div class="toolbar">
      <button id="addBtn" class="primary">新增软件</button>
      <span id="stat" class="muted"></span>
    </div>
    <table>
      <thead><tr><th>key</th><th>名称</th><th>分类</th><th>仓库</th><th>版本</th><th>来源</th><th></th></tr></thead>
      <tbody id="appRows"></tbody>
    </table>
  </div>

  <div id="editor" class="panel" hidden>
    <h2 id="edTitle">新增软件</h2>
    <div class="row">
      <div><label>Docker Hub 仓库</label><input id="dhInput" class="wide" placeholder="如 nginx 或 portainer/portainer-ce"></div>
      <button id="dhFetch">获取信息</button>
    </div>
    <div id="dhInfo" class="muted"></div>
    <div id="tagsBox" class="chips"></div>

    <h3>基本信息</h3>
    <div class="grid">
      <div><label>key（小写字母/数字/短横线）</label><input id="fKey" class="wide"></div>
      <div><label>名称</label><input id="fName" class="wide"></div>
      <div><label>分类</label><input id="fCategory" class="wide" placeholder="如 Web / 数据库"></div>
      <div><label>仓库地址（Docker Hub）</label><input id="fImage" class="wide" placeholder="nginx 或 portainer/portainer-ce"></div>
      <div><label>主页</label><input id="fHomepage" class="wide"></div>
      <div><label>版本列表（逗号分隔）</label><input id="fVersions" class="wide"><div id="versionsChips" class="chips"></div></div>
    </div>
    <h3>描述</h3>
    <input id="fDesc" class="wide" style="width:100%">

    <h3>暴露的参数</h3>
    <table class="param-table">
      <thead><tr><th style="width:18%">key</th><th style="width:18%">标签</th><th style="width:12%">类型</th><th style="width:16%">默认值</th><th style="width:20%">选项</th><th style="width:8%">必填</th><th></th></tr></thead>
      <tbody id="paramRows"></tbody>
    </table>
    <div style="margin-top:8px"><button id="addParam">添加参数</button></div>

    <h3>Compose 模板</h3>
    <textarea id="fCompose" spellcheck="false"></textarea>

    <div class="toolbar" style="margin-top:14px">
      <button id="saveBtn" class="primary">保存</button>
      <button id="cancelBtn">取消</button>
    </div>
    <div id="msg" class="muted"></div>
  </div>
</div>

<script>
let TOKEN = sessionStorage.getItem('op_admin_token') || '';
let editingKey = null; // null=新增, string=编辑

const $ = (id) => document.getElementById(id);

function api(path, opts) {
  opts = opts || {};
  opts.headers = Object.assign({ 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN }, opts.headers || {});
  return fetch(path, opts).then(async (r) => {
    if (r.status === 401) { showLogin(); throw new Error('令牌无效'); }
    const text = await r.text();
    let body = null;
    try { body = JSON.parse(text); } catch (e) { body = text; }
    if (!r.ok) throw new Error((body && body.error) || ('HTTP ' + r.status));
    return body;
  });
}

function showLogin() { $('login').hidden = false; $('main').hidden = true; $('editor').hidden = true; }

async function loadApps() {
  const cat = await api('/api/apps');
  const rows = cat.apps || [];
  $('stat').textContent = '共 ' + rows.length + ' 个应用';
  $('appRows').innerHTML = rows.map((a) => {
    const vs = a.versions || [];
    const shown = vs.slice(0, 2);
    const vsHtml = vs.length
      ? shown.map((v) => '<span class="tag">' + esc(v) + '</span>').join('') +
        (vs.length > shown.length ? '<span class="tag more">+' + (vs.length - shown.length) + '</span>' : '')
      : '<span class="dim">—</span>';
    return '<tr><td><code>' + esc(a.key) + '</code></td><td>' + esc(a.name || '') + '</td><td>' + esc(a.category || '') + '</td><td>' + esc(a.image || '—') + '</td><td>' + vsHtml + '</td><td>' + (a._managed ? '动态' : '内置') + '</td><td><button data-key="' + esc(a.key) + '">编辑</button></td></tr>';
  }).join('');
  $('appRows').querySelectorAll('button').forEach((b) => b.addEventListener('click', () => openEditor(b.dataset.key)));
}

function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

function paramRow(p) {
  p = p || { key: '', label: '', kind: 'text', default: '', options: [], required: true };
  const tr = document.createElement('tr');
  tr.innerHTML = '<td><input class="pKey" value="' + esc(p.key) + '"></td>' +
    '<td><input class="pLabel" value="' + esc(p.label) + '"></td>' +
    '<td><select class="pKind">' + ['text', 'select', 'readonly'].map((k) => '<option' + (p.kind === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></td>' +
    '<td><input class="pDefault" value="' + esc(p.default || '') + '"></td>' +
    '<td><input class="pOptions" value="' + esc((p.options || []).join(',')) + '"></td>' +
    '<td style="text-align:center"><input type="checkbox" class="pRequired"' + (p.required ? ' checked' : '') + '></td>' +
    '<td><button class="danger pDel">删</button></td>';
  tr.querySelector('.pDel').addEventListener('click', () => tr.remove());
  $('paramRows').appendChild(tr);
}

function collectParams() {
  return Array.from($('paramRows').querySelectorAll('tr')).map((tr) => {
    const p = {
      key: tr.querySelector('.pKey').value.trim(),
      label: tr.querySelector('.pLabel').value.trim(),
      kind: tr.querySelector('.pKind').value,
      default: tr.querySelector('.pDefault').value,
      options: tr.querySelector('.pOptions').value.split(',').map((s) => s.trim()).filter(Boolean),
      required: tr.querySelector('.pRequired').checked,
    };
    if (p.kind === 'readonly') p.readonly = true;
    return p;
  });
}

function setEditor(app) {
  editingKey = app ? app.key : null;
  $('edTitle').textContent = app ? '编辑 ' + app.key : '新增软件';
  $('fKey').value = app ? app.key : '';
  $('fKey').disabled = !!app;
  $('fName').value = app ? (app.name || '') : '';
  $('fCategory').value = app ? (app.category || '') : '';
  $('fImage').value = app ? (app.image || '') : '';
  $('fHomepage').value = app ? (app.homepage || '') : '';
  $('fVersions').value = app ? (app.versions || []).join(', ') : '';
  renderVersionChips();
  $('fDesc').value = app ? (app.description || '') : '';
  $('fCompose').value = app ? app.compose : 'services:\\n  app:\\n    image: ' + (app ? (app.image || 'nginx') : 'your-image') + ':\${IMAGE_VERSION}\\n    restart: unless-stopped\\n    ports:\\n      - \${PORT_BIND}:80\\n    networks:\\n      - openpanel-network\\nnetworks:\\n  openpanel-network:\\n    external: true\\n';
  $('paramRows').innerHTML = '';
  (app && app.params || [{ key: 'IMAGE_VERSION', label: '版本', kind: 'select', default: '', options: [], required: true }]).forEach(paramRow);
  $('tagsBox').innerHTML = '';
  $('dhInfo').textContent = '';
  $('msg').textContent = '';
  $('main').hidden = true;
  $('editor').hidden = false;
}

async function openEditor(key) {
  try {
    const app = await api('/api/apps/' + encodeURIComponent(key));
    setEditor(app);
  } catch (e) { flash(e.message, true); }
}

async function fetchDockerHub() {
  let repo = $('dhInput').value.trim() || $('fImage').value.trim();
  if (!repo) { flash('请先填 Docker Hub 仓库', true); return; }
  if (repo.indexOf('/') === -1) repo = 'library/' + repo;
  try {
    const info = await api('/api/dockerhub/repo/' + repo.split('/').map(encodeURIComponent).join('/'));
    $('dhInfo').textContent = '已获取：' + info.name + (info.official ? '（官方镜像）' : '') + ' · ' + (info.description || '无描述').slice(0, 80) + ' · pulls ' + (info.pulls || 0);
    if (!$('fName').value) $('fName').value = info.name;
    if (!$('fDesc').value) $('fDesc').value = info.description || '';
    $('fImage').value = repo;
    const tags = (info.tags || []).map((t) => t.name);
    $('tagsBox').innerHTML = tags.slice(0, 20).map((t) => '<span class="chip" title="点击加入版本列表">' + esc(t) + '</span>').join('');
    $('tagsBox').querySelectorAll('.chip').forEach((c) => c.addEventListener('click', () => {
      const cur = $('fVersions').value.split(',').map((s) => s.trim()).filter(Boolean);
      if (!cur.includes(c.textContent)) { cur.push(c.textContent); $('fVersions').value = cur.join(', '); }
      renderVersionChips();
    }));
    if (tags.length && !$('fVersions').value) $('fVersions').value = tags.slice(0, 10).join(', ');
    renderVersionChips();
    // 没有 IMAGE_VERSION 参数时补一个，选项用抓取到的版本
    const params = collectParams();
    if (!params.some((p) => p.key === 'IMAGE_VERSION') && tags.length) {
      paramRow({ key: 'IMAGE_VERSION', label: '版本', kind: 'select', default: tags[0], options: tags.slice(0, 20), required: true });
    }
  } catch (e) {
    flash('Docker Hub 获取失败：' + e.message, true);
  }
}

function collectApp() {
  const app = {
    key: $('fKey').value.trim(),
    name: $('fName').value.trim(),
    category: $('fCategory').value.trim(),
    description: $('fDesc').value.trim(),
    image: $('fImage').value.trim(),
    homepage: $('fHomepage').value.trim(),
    versions: parseVersions(),
    params: collectParams(),
    compose: $('fCompose').value,
  };
  return app;
}

function parseVersions() {
  return $('fVersions').value.split(',').map((s) => s.trim()).filter(Boolean);
}

function renderVersionChips() {
  const vs = parseVersions();
  $('versionsChips').innerHTML = vs.length
    ? vs.map((v) => '<span class="tag remove" title="点击移除">' + esc(v) + '</span>').join('')
    : '<span class="dim">暂无版本</span>';
  $('versionsChips').querySelectorAll('.tag.remove').forEach((c) => c.addEventListener('click', () => {
    const cur = parseVersions();
    const i = cur.indexOf(c.textContent);
    if (i >= 0) cur.splice(i, 1);
    $('fVersions').value = cur.join(', ');
    renderVersionChips();
  }));
}

async function save() {
  const app = collectApp();
  try {
    if (editingKey) {
      await api('/api/apps/' + encodeURIComponent(editingKey), { method: 'PATCH', body: JSON.stringify(app) });
    } else {
      await api('/api/apps', { method: 'POST', body: JSON.stringify(app) });
    }
    flash('已保存', false);
    $('editor').hidden = true;
    $('main').hidden = false;
    await loadApps();
  } catch (e) { flash(e.message, true); }
}

function flash(text, isErr) { const m = $('msg'); m.textContent = text; m.className = isErr ? 'err' : 'ok'; }

$('loginBtn').addEventListener('click', async () => {
  TOKEN = $('token').value.trim();
  if (!TOKEN) return;
  sessionStorage.setItem('op_admin_token', TOKEN);
  try {
    $('login').hidden = true;
    $('main').hidden = false;
    await loadApps();
  } catch (e) { showLogin(); flash(e.message, true); }
});

$('addBtn').addEventListener('click', () => setEditor(null));
$('cancelBtn').addEventListener('click', () => { $('editor').hidden = true; $('main').hidden = false; });
$('dhFetch').addEventListener('click', fetchDockerHub);
$('addParam').addEventListener('click', () => paramRow());
  $('fVersions').addEventListener('input', renderVersionChips);
$('saveBtn').addEventListener('click', save);

if (TOKEN) { $('login').hidden = true; $('main').hidden = false; loadApps().catch(showLogin); }
</script>
</body>
</html>`;
