#!/usr/bin/env node
// 汇总 apps/ 下所有应用生成 catalog.json（供 Worker KV 同步）
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const appsDir = join(root, 'apps');

const apps = readdirSync(appsDir, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => {
    const dir = join(appsDir, d.name);
    const meta = JSON.parse(readFileSync(join(dir, 'app.json'), 'utf8'));
    const composeFile = meta.compose ?? 'compose.yaml';
    const compose = readFileSync(join(dir, composeFile), 'utf8');
    // 校验：占位符必须都在 params 中定义（PORT_BIND 为安装方派生变量）
    const derived = new Set(['PORT_BIND']);
    const defined = new Set((meta.params ?? []).map((p) => p.key));
    for (const m of compose.matchAll(/\$\{([A-Z0-9_]+)\}/g)) {
      if (!defined.has(m[1]) && !derived.has(m[1])) {
        throw new Error(`应用 ${meta.key} 的 compose 引用了未定义参数: ${m[1]}`);
      }
    }
    return { ...meta, compose };
  })
  .sort((a, b) => a.key.localeCompare(b.key));

// 分类默认顺序（与 OpenPanel 商店子导航一致）；未列出的分类按字典序排在后面
const DEFAULT_CATEGORY_ORDER = ['数据库', 'Web', '监控', '工具'];

function buildCategories(apps) {
  const cats = Array.from(new Set(apps.map((a) => a.category).filter(Boolean)));
  return [
    ...DEFAULT_CATEGORY_ORDER.filter((c) => cats.includes(c)),
    ...cats
      .filter((c) => !DEFAULT_CATEGORY_ORDER.includes(c))
      .sort((a, b) => a.localeCompare(b, 'zh')),
  ];
}

const catalog = {
  version: 2,
  generated_at: new Date().toISOString(),
  categories: buildCategories(apps),
  apps,
};

writeFileSync(join(root, 'catalog.json'), JSON.stringify(catalog, null, 2) + '\n');
console.log(`catalog built: ${apps.length} apps`);
