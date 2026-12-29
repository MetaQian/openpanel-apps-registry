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
  .catbar { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-top: 10px; }
  .catItem { display: inline-flex; align-items: center; gap: 4px; background: #f0f1f3; border: 1px solid #e2e4e8; border-radius: 6px; padding: 3px 8px; font-size: 13px; }
  .catItem .catName { cursor: pointer; font-weight: 600; padding: 0 2px; }
  .catItem .catName:hover { color: #3370ff; }
  .catCount { background: #fff; border: 1px solid #e2e4e8; border-radius: 8px; padding: 0 6px; font-size: 11px; color: #646a73; }
  .catItem button { padding: 1px 7px; font-size: 12px; }
  .catRenameInput { width: 130px; }
  .muted.err { color: #d83931; }
  .muted.ok { color: #2ea121; }
  .modalMask { position: fixed; inset: 0; background: rgba(0,0,0,.45); display: flex; align-items: center; justify-content: center; z-index: 100; }
  .modalBox { background: #fff; border-radius: 8px; padding: 20px; width: 440px; max-width: calc(100vw - 40px); box-shadow: 0 8px 32px rgba(0,0,0,.25); }
  .modalBox h3 { margin: 0 0 10px; font-size: 15px; }
  .modalBox .muted { line-height: 1.7; margin-bottom: 16px; }
  .modalActions { display: flex; gap: 8px; justify-content: flex-end; }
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
    <div class="panel">
      <h2>分类管理</h2>
      <div class="muted">分类以导航栏方式展示：点名称改名，‹ › 调整顺序，删 删除。删除及影响应用的改名都会弹出二次确认；改名 / 删除会同步更新应用的分类（内置应用将转为动态管理）。</div>
      <div class="catbar" id="catBar"></div>
      <div style="margin-top:10px"><button id="catAddShow">＋ 添加分类</button></div>
      <div id="catAddRow" class="row" style="margin:10px 0 0" hidden>
        <div><label>新分类名称</label><input id="catAddInput" class="wide" placeholder="如 AI / 面板"></div>
        <button id="catAddOk" class="primary">添加</button>
        <button id="catAddCancel">取消</button>
      </div>
      <div id="catMsg" class="muted" style="margin-top:8px"></div>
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
      <div>
        <label>分类</label>
        <div style="display:flex;gap:6px">
          <select id="fCategory" class="wide" style="flex:1"></select>
          <button id="addCatBtn" title="添加新分类">＋</button>
        </div>
        <div id="newCatRow" style="display:flex;gap:6px;margin-top:6px" hidden>
          <input id="newCatInput" class="wide" placeholder="新分类名称" style="flex:1">
          <button id="newCatOk" class="primary">添加</button>
          <button id="newCatCancel">取消</button>
        </div>
      </div>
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

  <div id="modal" class="modalMask" hidden>
    <div class="modalBox">
      <h3 id="mTitle">请确认</h3>
      <div id="mBody" class="muted"></div>
      <div class="modalActions">
        <button id="mCancel">取消</button>
        <button id="mOk" class="danger">确认</button>
      </div>
    </div>
  </div>
</div>

<script>
let TOKEN = sessionStorage.getItem('op_admin_token') || '';
let editingKey = null; // null=新增, string=编辑
let APPS = []; // 当前应用列表（分类计数用）
let CATEGORIES = []; // 分类列表（导航栏顺序）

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
  APPS = rows;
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
  renderCategoryOptions(app ? app.category || '' : '');
  $('newCatRow').hidden = true;
  $('newCatInput').value = '';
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
    await ensureCategories();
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

// ---------- 分类管理 ----------

function catFlash(text, isErr) {
  const m = $('catMsg');
  m.textContent = text || '';
  m.className = 'muted' + (isErr ? ' err' : text ? ' ok' : '');
}

async function loadCategories() {
  try {
    const res = await api('/api/categories');
    CATEGORIES = res.categories || [];
  } catch (e) {
    CATEGORIES = [];
    catFlash('分类加载失败：' + e.message + '，请刷新重试', true);
  }
  renderCatBar();
}

// 页面内二次确认弹窗（替代 window.confirm，避免误触/一键回车确认）
function confirmModal(opts) {
  return new Promise((resolve) => {
    $('mTitle').textContent = opts.title || '请确认';
    $('mBody').innerHTML = opts.body || '';
    const ok = $('mOk');
    ok.textContent = opts.okText || '确认';
    ok.className = opts.danger === false ? 'primary' : 'danger';
    $('modal').hidden = false;
    const cleanup = (v) => {
      $('modal').hidden = true;
      ok.removeEventListener('click', onOk);
      $('mCancel').removeEventListener('click', onNo);
      resolve(v);
    };
    const onOk = () => cleanup(true);
    const onNo = () => cleanup(false);
    ok.addEventListener('click', onOk);
    $('mCancel').addEventListener('click', onNo);
  });
}

function renderCatBar() {
  const bar = $('catBar');
  bar.innerHTML = '';
  if (!CATEGORIES.length) {
    const dim = document.createElement('span');
    dim.className = 'dim';
    dim.textContent = '暂无分类，点击下方按钮添加';
    bar.appendChild(dim);
  }
  CATEGORIES.forEach((name, i) => {
    const used = APPS.filter((a) => (a.category || '').trim() === name).length;
    const item = document.createElement('span');
    item.className = 'catItem';
    item.innerHTML =
      '<button class="catMove" data-d="-1"' + (i === 0 ? ' disabled' : '') + ' title="前移">‹</button>' +
      '<b class="catName" title="点击改名">' + esc(name) + '</b>' +
      '<span class="catCount" title="使用该分类的应用数">' + used + '</span>' +
      '<button class="catDel danger" title="删除分类">删</button>' +
      '<button class="catMove" data-d="1"' + (i === CATEGORIES.length - 1 ? ' disabled' : '') + ' title="后移">›</button>';
    item.querySelector('.catName').addEventListener('click', () => startRename(item, name));
    item.querySelector('.catDel').addEventListener('click', () => void deleteCategory(name, used));
    item.querySelectorAll('.catMove').forEach((b) =>
      b.addEventListener('click', () => void moveCategory(i, i + Number(b.getAttribute('data-d'))))
    );
    bar.appendChild(item);
  });
}

function startRename(item, name) {
  item.innerHTML =
    '<input class="catRenameInput" value="' + esc(name) + '">' +
    '<button class="primary catOk">确定</button>' +
    '<button class="catCancel">取消</button>';
  const input = item.querySelector('.catRenameInput');
  input.focus();
  input.select();
  const commit = () => {
    const to = input.value.trim();
    if (!to || to === name) { renderCatBar(); return; }
    void doRename(name, to);
  };
  item.querySelector('.catOk').addEventListener('click', commit);
  item.querySelector('.catCancel').addEventListener('click', () => renderCatBar());
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') commit();
    if (e.key === 'Escape') renderCatBar();
  });
}

async function doRename(from, to) {
  const affected = APPS.filter((a) => (a.category || '').trim() === from);
  if (affected.length) {
    const ok = await confirmModal({
      title: '重命名分类',
      body:
        '「' + esc(from) + '」下有 ' + affected.length + ' 个应用：' +
        affected.map((a) => esc(a.name || a.key)).join('、') +
        '<br>改名后这些应用将同步归入「' + esc(to) + '」，其中的内置应用会转为动态管理。' +
        '<br><br>确定要改名吗？',
      okText: '确认改名',
      danger: false,
    });
    if (!ok) { renderCatBar(); return; }
  }
  try {
    const res = await api('/api/categories/rename', { method: 'POST', body: JSON.stringify({ from: from, to: to }) });
    catFlash('已改名' + (res.moved ? '，同步 ' + res.moved + ' 个应用' : ''), false);
    if (res.moved) await loadApps();
    await loadCategories();
  } catch (e) {
    catFlash(e.message, true);
    renderCatBar();
  }
}

async function deleteCategory(name, used) {
  const affected = APPS.filter((a) => (a.category || '').trim() === name);
  let body = '此操作会立即把「' + esc(name) + '」从分类导航中移除。删除后如需恢复，需要重新添加该分类，并重新调整顺序与应用归类。';
  if (affected.length) {
    body +=
      '<br><br>该分类下有 ' + affected.length + ' 个应用：' +
      affected.map((a) => esc(a.name || a.key)).join('、') +
      '<br>删除后这些应用将归入「其他」，其中的内置应用会转为动态管理。';
  }
  body += '<br><br>确定要删除吗？';
  const ok = await confirmModal({ title: '删除分类', body: body, okText: '确认删除' });
  if (!ok) return;
  try {
    const res = await api('/api/categories/' + encodeURIComponent(name), { method: 'DELETE' });
    catFlash('已删除' + (res.moved ? '，' + res.moved + ' 个应用归入「其他」' : ''), false);
    if (res.moved) await loadApps();
    await loadCategories();
  } catch (e) {
    catFlash(e.message, true);
  }
}

async function moveCategory(from, to) {
  if (to < 0 || to >= CATEGORIES.length || from === to) return;
  const next = CATEGORIES.slice();
  const m = next.splice(from, 1)[0];
  next.splice(to, 0, m);
  try {
    await api('/api/categories', { method: 'PATCH', body: JSON.stringify({ categories: next }) });
    await loadCategories();
  } catch (e) {
    catFlash(e.message, true);
  }
}

function showCatAdd(show) {
  $('catAddRow').hidden = !show;
  $('catAddShow').hidden = show;
  if (show) { $('catAddInput').value = ''; $('catAddInput').focus(); }
}

async function addCategory() {
  const name = $('catAddInput').value.trim();
  if (!name) return;
  try {
    await api('/api/categories', { method: 'POST', body: JSON.stringify({ name: name }) });
    catFlash('已添加分类「' + name + '」', false);
    showCatAdd(false);
    await loadCategories();
  } catch (e) {
    catFlash(e.message, true);
  }
}

function renderCategoryOptions(selected) {
  const sel = $('fCategory');
  sel.innerHTML = '';
  const addOpt = (v, t) => {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = t;
    if (v === selected) o.selected = true;
    sel.appendChild(o);
  };
  addOpt('', '（未分类）');
  if (!CATEGORIES.length) {
    const hint = document.createElement('option');
    hint.textContent = '（暂无分类，可在「分类管理」中添加）';
    hint.disabled = true;
    sel.appendChild(hint);
  }
  if (selected && CATEGORIES.indexOf(selected) === -1) addOpt(selected, selected);
  CATEGORIES.forEach((c) => addOpt(c, c));
}

// 打开编辑器前确保分类已加载（避免下拉为空）
async function ensureCategories() {
  if (!CATEGORIES.length) await loadCategories();
}

async function editorAddCategory() {
  const name = $('newCatInput').value.trim();
  if (!name) return;
  try {
    await api('/api/categories', { method: 'POST', body: JSON.stringify({ name: name }) });
    await loadCategories();
    renderCategoryOptions(name);
    $('fCategory').value = name;
    $('newCatRow').hidden = true;
    flash('已添加分类「' + name + '」', false);
  } catch (e) {
    flash(e.message, true);
  }
}

$('loginBtn').addEventListener('click', async () => {
  TOKEN = $('token').value.trim();
  if (!TOKEN) return;
  sessionStorage.setItem('op_admin_token', TOKEN);
  try {
    $('login').hidden = true;
    $('main').hidden = false;
    await loadApps();
    await loadCategories();
  } catch (e) { showLogin(); flash(e.message, true); }
});

$('addBtn').addEventListener('click', async () => { await ensureCategories(); setEditor(null); });
$('cancelBtn').addEventListener('click', () => { $('editor').hidden = true; $('main').hidden = false; });
$('dhFetch').addEventListener('click', fetchDockerHub);
$('addParam').addEventListener('click', () => paramRow());
$('fVersions').addEventListener('input', renderVersionChips);
$('saveBtn').addEventListener('click', save);
$('catAddShow').addEventListener('click', () => showCatAdd(true));
$('catAddOk').addEventListener('click', () => void addCategory());
$('catAddCancel').addEventListener('click', () => showCatAdd(false));
$('catAddInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') void addCategory(); });
$('addCatBtn').addEventListener('click', () => {
  const row = $('newCatRow');
  row.hidden = !row.hidden;
  if (!row.hidden) { $('newCatInput').value = ''; $('newCatInput').focus(); }
});
$('newCatOk').addEventListener('click', () => void editorAddCategory());
$('newCatCancel').addEventListener('click', () => { $('newCatRow').hidden = true; });
$('newCatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') void editorAddCategory(); });

if (TOKEN) { $('login').hidden = true; $('main').hidden = false; loadApps().then(() => loadCategories()).catch(showLogin); }
</script>
</body>
</html>`;
