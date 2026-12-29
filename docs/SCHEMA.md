# 应用元数据 Schema（apps/<key>/app.json）

```jsonc
{
  "key": "redis",                 // 唯一标识（小写字母、数字、-）
  "name": "Redis",                // 展示名
  "description": "内存缓存",       // 一句话描述
  "category": "数据库",            // 分类：Web / 数据库 / 工具 ...
  "homepage": "https://redis.io", // 可选
  "keywords": ["cache"],          // 可选，搜索用
  "image": "redis",               // Docker Hub 仓库（无命名空间时默认 library/<name>）
  "versions": ["7-alpine", "7"],  // 可选，基线版本列表（完整 tag 由 Worker 实时合并 Docker Hub）
  "params": [                     // 安装表单参数（顺序即表单顺序）
    {
      "key": "HOST_PORT",         // 占位符名（compose.yaml 中 ${HOST_PORT}）
      "label": "主机端口",
      "kind": "text",             // text | password | select | readonly
      "default": "6379",          // 可选默认值
      "options": [],              // select 类型的可选项
      "hint": null,               // 可选提示文案
      "readonly": false,          // 只读展示字段（不写入 .env）
      "required": true
    }
  ],
  "compose": "compose.yaml"       // 模板文件名（相对应用目录）
}
```

compose.yaml 中只允许出现 `${PARAM_KEY}` 占位符（PARAM_KEY 必须在 params 中定义），
安装方负责将值写入项目 `.env` 供 docker compose 解析。

## 动态应用（管理后台新增 / 修改）

线上仓库支持两类应用：

- **内置应用**：本仓库 `apps/<key>/` 下的静态定义，随 catalog 同步到 KV；
- **动态应用**：通过管理后台（`/admin`）新增或修改，保存在 KV 的 `overrides` 键
  （JSON 映射 `key -> 应用对象`），对外与内置应用合并展示（动态应用带 `_managed: true` 标记）。

写接口（需 `Authorization: Bearer <ADMIN_TOKEN>`）：

- `POST /api/apps` 新增应用（key 不可与已有应用重复）
- `PATCH /api/apps/<key>` 修改应用信息（名称、描述、分类、仓库地址、版本、参数、compose）

Docker Hub 代理（只读，供管理后台取数）：

- `GET /api/dockerhub/search?q=` 搜索镜像
- `GET /api/dockerhub/repo/<ns>/<name>` 镜像信息 + 最近 30 个 tag

Docker Hub 对 Cloudflare 出口 IP 限流时，Worker 自动回退到 KV 缓存（`dh-cache`，6 小时新鲜度）。

## 分类管理

分类以导航栏方式展示和管理，是独立于应用的实体：

- 分类顺序固定按拼音首字母自动排序（`localeCompare('zh')`），不支持手动调序；
  Worker 读写时都会排序，历史无序数据自动归一；
- `catalog.json` 携带 `categories` 数组（由 `scripts/build-catalog.mjs` 排序生成）；
- 管理后台的改动写入 KV `categories` 键（字符串数组）；
- KV 缺失时按「基线 categories → 应用现有分类」推导，只读不写回。

接口（写操作需 `Authorization: Bearer <ADMIN_TOKEN>`）：

- `GET /api/categories` 分类列表（已排序）
- `POST /api/categories` `{ name }` 添加分类（重名 409）
- `POST /api/categories/rename` `{ from, to }` 改名，并同步更新应用的分类
- `DELETE /api/categories/<name>` 删除分类，使用中的应用归入「其他」（category 置空）

同步规则：改名 / 删除会更新动态应用（overrides）的分类；内置应用无法直接修改，
会物化为 overrides（转为动态管理，带 `_managed: true`）。新增 / 修改应用时
（`POST /api/apps`、`PATCH /api/apps/<key>`）使用不存在的分类会自动登记到分类列表。
