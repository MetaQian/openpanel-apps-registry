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

## Cloudflare 部署教程

线上软件商店 = Cloudflare Worker（API + 首页 + 管理后台）+ KV（目录数据）+
Workers Builds（GitHub 集成，push 自动部署）。从零部署按下面步骤走。

### 1. 准备条件

- 本仓库已推送到 GitHub
- Cloudflare 账号（免费版即可）

### 2. 创建 KV 命名空间

```bash
cd worker
npx wrangler kv namespace create CATALOG
```

把返回的 `id` 填入 `worker/wrangler.jsonc` 的 `kv_namespaces[].id`
（id 非敏感信息，可以提交进仓库）。

### 3. 创建 Worker 并连接 GitHub 仓库（Workers Builds）

1. Cloudflare 控制台 → **Workers & Pages** → **Create**，创建一个空 Worker
   （如 `openpanel-apps-registry`）
2. 进入该 Worker → **Settings** → **Builds**：连接 GitHub 并按提示授权
   （首次连接需要），选择本仓库（`MetaQian/openpanel-apps-registry`）、
   生产分支 `main`
3. 填写构建 / 部署命令：
   - **Build command**：`node scripts/build-catalog.mjs`
   - **Deploy command**：`cd worker && npx wrangler deploy && npx wrangler kv key put catalog --path ../catalog.json --binding CATALOG --remote`

之后每次 push 到 `main` 会自动执行：汇总 catalog → 部署 Worker → 同步 KV。

### 4. 设置管理令牌

两种任选其一（Worker 优先读 Secret，没有 Secret 时回退读 KV 的 `admin_token`）：

- 控制台 → Worker → **Settings** → **Variables and Secrets** → 添加
  `ADMIN_TOKEN`（类型选 Secret）
- 写入 KV：

```bash
npx wrangler kv key put admin_token "你的令牌" --binding CATALOG --remote \
  -c worker/wrangler.jsonc
```

`/admin` 管理后台用该令牌登录；所有写接口也需要它（`Authorization: Bearer <令牌>`）。

### 5. 绑定域名

- 默认子域名：Worker → **Settings** → **Domains & Routes** 里查看 workers.dev
  地址，形如 `https://openpanel-apps-registry.<你的子域>.workers.dev`
- 自定义域名（可选）：在同一页面添加 Custom Domain，
  如 `registry.jaricloud.ccwu.cc`（域名需托管在 Cloudflare DNS）

### 6. 验证部署

```bash
curl https://<你的域名>/api/health        # {"status":"ok"}
curl https://<你的域名>/api/apps          # 应用目录（含 categories）
curl https://<你的域名>/api/categories    # 分类列表（拼音首字母排序）
```

浏览器打开 `/admin`，用第 4 步的令牌登录，能看到应用列表与分类管理即部署成功。

### 7. 日常更新

- 修改 `apps/`、`worker/`、`scripts/` 后 push 到 `main`，CF 自动构建部署
- 不想等 CI 时手动同步：

```bash
node scripts/build-catalog.mjs
cd worker
npx wrangler deploy
npx wrangler kv key put catalog --path ../catalog.json --binding CATALOG --remote
```

### 8. OpenPanel 指向线上仓库

OpenPanel → 设置 → 应用商店 → 线上仓库地址：填入第 5 步的 URL，保存后立即同步。

## API

| 路径 | 说明 |
| --- | --- |
| `GET /api/health` | 健康检查 |
| `GET /api/apps` | 应用目录（含 compose 模板与参数定义） |
| `GET /api/apps/<key>` | 单个应用详情 |
| `GET /api/apps/<key>/versions` | 多版本列表（基线 + Docker Hub 合并） |
| `GET /api/categories` | 分类列表（按拼音首字母自动排序） |
| `POST /api/categories` | 添加分类（需 Bearer ADMIN_TOKEN） |
| `POST /api/categories/rename` | 分类改名并同步应用分类 |
| `DELETE /api/categories/<name>` | 删除分类（使用中的应用归入「其他」） |
| `GET /api/dockerhub/search?q=` | Docker Hub 镜像搜索 |
| `GET /api/dockerhub/repo/<ns>/<name>` | Docker Hub 镜像信息 + tag 列表 |
| `POST /api/apps` | 新增软件（需 Bearer ADMIN_TOKEN） |
| `PATCH /api/apps/<key>` | 修改软件信息（需 Bearer ADMIN_TOKEN） |

管理后台：`/admin`（新增 / 编辑软件、分类管理，默认从 Docker Hub 获取数据）。

## 分类

分类是导航栏式管理的一等实体，顺序固定按拼音首字母自动排序（不支持手动调序）：
`catalog.json` 携带默认分类列表，管理后台的改动
存入 KV `categories` 键（写操作需 ADMIN_TOKEN）。改名 / 删除分类会同步更新应用
分类（内置应用物化为 overrides，转为动态管理）；新增应用时使用不存在的分类会
自动登记。详见 [docs/SCHEMA.md](docs/SCHEMA.md)。
