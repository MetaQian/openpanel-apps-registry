# OpenPanel Apps Registry

OpenPanel 应用商店的线上软件仓库：应用元数据 + compose 模板存放在本仓库，
通过 GitHub Actions 同步到 Cloudflare Worker + KV 对外提供只读 API，
OpenPanel 的应用商店从该线上仓库获取应用信息。

## 线上地址

```
https://openpanel-apps-registry.xichengqian.workers.dev
```

OpenPanel 侧配置 `OPENPANEL_APPS_REGISTRY` 指向该地址即可启用远程软件源
（失败时自动回退内置模板）。

## 结构

```
apps/<key>/
  app.json      # 应用元数据：名称/描述/分类/参数定义
  compose.yaml  # compose 模板（${VAR} 占位符，值由安装方写入 .env）
scripts/build-catalog.mjs  # 汇总 apps/ 生成 catalog.json
worker/                  # Cloudflare Worker（KV 只读 API）
.github/workflows/sync.yml  # push main 时构建 catalog 并同步到 KV + 部署 Worker
```

## 本地开发

```bash
node scripts/build-catalog.mjs        # 生成 catalog.json
cd worker
npm install
npx wrangler dev &                    # 本地起 Worker（KV 为 local 模式）
npx wrangler kv key put catalog --local --path ../catalog.json --binding CATALOG
curl http://127.0.0.1:8787/api/apps   # 验证目录
```

## 部署（需要凭证）

1. GitHub：创建仓库并 push 本目录（需 Personal Access Token，repo 权限）
2. Cloudflare：
   ```bash
   npx wrangler login                      # 或配置 CLOUDFLARE_API_TOKEN
   npx wrangler kv namespace create CATALOG  # 创建 KV，把 id 填进 worker/wrangler.jsonc
   ```
3. GitHub 仓库 Settings → Secrets 添加 `CLOUDFLARE_API_TOKEN`
   （权限：Workers Scripts:Edit、Workers KV Storage:Edit、Account Settings:Read）
4. push 到 main 触发 Actions 同步

手动同步（不用 Actions）：

```bash
node scripts/build-catalog.mjs
cd worker
npx wrangler deploy
npx wrangler kv key put catalog --path ../catalog.json --binding CATALOG --remote
```

## API

| 路径 | 说明 |
| --- | --- |
| `GET /api/health` | 健康检查 |
| `GET /api/apps` | 应用目录（含 compose 模板与参数定义） |
| `GET /api/apps/<key>` | 单个应用详情 |
| `GET /api/apps/<key>/versions` | 多版本列表（基线 + Docker Hub 合并） |
| `GET /api/dockerhub/search?q=` | Docker Hub 镜像搜索 |
| `GET /api/dockerhub/repo/<ns>/<name>` | Docker Hub 镜像信息 + tag 列表 |
| `POST /api/apps` | 新增软件（需 Bearer ADMIN_TOKEN） |
| `PATCH /api/apps/<key>` | 修改软件信息（需 Bearer ADMIN_TOKEN） |

管理后台：`/admin`（新增 / 编辑软件，默认从 Docker Hub 获取数据）。
