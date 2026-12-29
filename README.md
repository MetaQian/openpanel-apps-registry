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
部署走 Cloudflare 原生 Git 集成（见下），push main 自动构建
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

## 部署

### Cloudflare 原生 Git 集成（推荐，当前在用）

Workers 控制台连接本仓库（MetaQian/openpanel-apps-registry，生产分支 main），
构建/部署在 CF 侧执行，无需任何 secret：

- 构建命令：`node scripts/build-catalog.mjs`
- 部署命令：`cd worker && npx wrangler deploy && npx wrangler kv key put catalog --path ../catalog.json --binding CATALOG --remote`

push 到 main 自动构建 + 部署 Worker + 同步 KV。

### 手动同步（不想等 CI 时）

```bash
node scripts/build-catalog.mjs
npx wrangler kv key put catalog --path catalog.json --binding CATALOG --remote \
  -c worker/wrangler.jsonc
```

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
| `GET /api/categories` | 分类列表（顺序即导航栏顺序） |
| `POST /api/categories` | 添加分类（需 Bearer ADMIN_TOKEN） |
| `POST /api/categories/rename` | 分类改名并同步应用分类 |
| `DELETE /api/categories/<name>` | 删除分类（使用中的应用归入「其他」） |
| `PATCH /api/categories` | 调整分类顺序 |
| `GET /api/dockerhub/search?q=` | Docker Hub 镜像搜索 |
| `GET /api/dockerhub/repo/<ns>/<name>` | Docker Hub 镜像信息 + tag 列表 |
| `POST /api/apps` | 新增软件（需 Bearer ADMIN_TOKEN） |
| `PATCH /api/apps/<key>` | 修改软件信息（需 Bearer ADMIN_TOKEN） |

管理后台：`/admin`（新增 / 编辑软件、分类管理，默认从 Docker Hub 获取数据）。

## 分类

分类是导航栏式管理的一等实体：`catalog.json` 携带默认分类顺序，管理后台的改动
存入 KV `categories` 键（写操作需 ADMIN_TOKEN）。改名 / 删除分类会同步更新应用
分类（内置应用物化为 overrides，转为动态管理）；新增应用时使用不存在的分类会
自动登记。详见 [docs/SCHEMA.md](docs/SCHEMA.md)。
