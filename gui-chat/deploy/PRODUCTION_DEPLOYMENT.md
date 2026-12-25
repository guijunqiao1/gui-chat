# Gui Chat 生产部署说明（self-hosted runner 标准流程）

发布链路：

`push main/master → GitHub Actions 校验 → ECS 上的 self-hosted runner 构建镜像并推送 TCR → 同一 runner 用 docker compose 拉取该镜像并滚动更新 → /api/health 健康检查`

流水线定义在仓库根 `.github/workflows/main.yml`，共三个 Job：

| Job | Runner | 做什么 |
| --- | --- | --- |
| `validate` | `ubuntu-latest` | pnpm 安装、prisma generate、格式/ESLint、`next build` dry-run |
| `build-and-push-tcr` | `[self-hosted, linux, x64, gui-chat-ecs]` | 登录 TCR，`docker build` 出不可变镜像（tag = commit 短 sha），推 sha / 日期构建号 / latest 三个 tag |
| `deploy-ecs` | 同上 | 写 `.env` 与 `docker-compose.override.yml`，`docker compose pull`、`up -d postgres` + pgvector、`up -d` 滚动更新、`/api/health` 健康检查 |

镜像仓库为腾讯云 TCR（`ccr.ccs.tencentyun.com`），部署目录 `/opt/sky-chat-app`，编排文件用项目根 `docker-compose.yml`（仅 `app` + `postgres`，3000 端口）。`backend/`（FastAPI）不参与部署，已由 `.dockerignore` 排除。

## 为什么用 self-hosted runner

GitHub 托管 runner 在海外，向国内 TCR 推送 100MB+ 镜像层实测无进度挂死（BuildKit pusher 45 分钟、docker CLI 20 分钟均卡住）。把 runner 常驻在 ECS 上后，构建、推送、拉取都在国内网络完成，整条流水线约 2 分钟。

- runner 安装目录：`/opt/actions-runner`（v2.339.1）
- 运行用户 `actions`（属 `docker` 组），systemd 服务 `actions.runner.guijunqiao1-gui-chat.gui-chat-ecs.service`
- 常用命令：`cd /opt/actions-runner && ./svc.sh status|stop|start`

## GitHub Actions Secrets

| Secret | 用途 |
| --- | --- |
| `TCR_REGISTRY` / `TCR_NAMESPACE` / `TCR_REPOSITORY` | 实例域名、命名空间、仓库名 |
| `TCR_USERNAME` / `TCR_PASSWORD` | **长期访问凭证**（临时凭证 1 小时过期，不适用于 CI/CD） |
| `PROD_ENV_FILE` | 整份生产 .env；不配则逐项读取下方 Secret |
| `DATABASE_URL` / `AUTH_SECRET` / `NEXTAUTH_SECRET` / `JWT_SECRET` / `SILICONFLOW_API_KEY` | 未配 `PROD_ENV_FILE` 时必需 |
| `NEXTAUTH_URL` | 可选，默认 `http://8.147.65.185:3000`。决定 OAuth 回调地址，必须与浏览器访问地址一致；正式域名 + HTTPS 上线后改为 `https://<域名>`，并同步第三方控制台回调 |
| `TAVILY_API_KEY`、OAuth 凭据、`ENABLE_RAG`、`RAG_EMBEDDING_MODEL` | 可选 |

`.env` 由流水线生成并 `chmod 600`（部署目录属主为 `actions`）；`DATABASE_URL` 会被 compose 的 `environment` 覆盖成容器内 `postgres:5432/guichat`。密钥请使用 URL 安全的随机字符串，不含 `#`、空格、未转义 `$`。

注意：不要在 `job outputs` 里传递由 Secret 拼成的值——GitHub 会在下游 Job 中清空它（本流水线因此让 deploy Job 用同一套 Secret 自行重算镜像地址）。

## 数据库迁移

`docker-entrypoint.sh` 启动时执行 `prisma migrate deploy`。**`prisma/migrations/` 必须完整提交到仓库**：曾因 `.gitignore` 忽略全部迁移、只放行 RAG 增量迁移，导致空库报 `relation "User" does not exist` 并留下失败迁移记录（P3009）。现已放开忽略规则并补齐 8 个历史迁移。

若将来再出现 P3009，在部署目录执行（先 `docker compose stop app` 防止重启循环反复写入失败记录）：

```bash
docker compose run --rm --no-deps --entrypoint sh app -c \
  'prisma migrate resolve --rolled-back <migration_name>'
docker compose up -d app
```

另外 Next.js standalone 会带上项目根 `prisma.config.ts`，其 `import "prisma/config"` 在运行镜像里不存在，故 Dockerfile runner 阶段已 `rm -f /app/prisma.config.ts`；运行期 schema/migrations 由 Dockerfile 单独 COPY 提供。

## 发布后检查

```bash
cd /opt/sky-chat-app
docker compose ps
docker compose logs -f --tail 200 app postgres
curl -fsS http://127.0.0.1:3000/api/health
```

公网访问需在云控制台安全组放行 3000，或由 CLB / Nginx 反代 443 → 3000。数据库数据在 Docker 卷 `postgres_data` 中，升级不会删除，仍建议制定 `pg_dump` 备份计划。
