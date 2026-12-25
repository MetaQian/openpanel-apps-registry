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
