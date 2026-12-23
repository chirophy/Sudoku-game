# 数独游戏 Docker 部署

当前版本为 **v1.0.2**，默认镜像配置保持使用 `chirophy/sudoku-game:latest`（Docker Hub 同时发布 `latest` 与 `v1.0.2` 两个标签）。镜像基于非 root 的 [nginxinc/nginx-unprivileged](https://hub.docker.com/r/nginxinc/nginx-unprivileged) `stable-alpine` 基础镜像构建，容器内监听 `8080` 端口，内置 `server_tokens off`、基础安全响应头（CSP、`X-Content-Type-Options`、`X-Frame-Options` 等）以及 `HEALTHCHECK` 健康检查。

## 使用 Docker Compose 部署

将 `docker/` 文件夹和项目根目录的 `index.html`、`styles.css`、`script.js`、`icon.svg` 复制到装有 Docker 和 Docker Compose 的服务器，保持原目录结构。在项目根目录运行以下命令。

```sh
docker compose -f docker/compose.yaml up -d --build
docker compose -f docker/compose.yaml ps
```

`docker/compose.yaml` 默认启用了只读根文件系统（`read_only: true`）、最小权限（`cap_drop: [ALL]`）与 `no-new-privileges:true`。

启动后，在浏览器访问 `http://服务器IP:8100/`。在服务器本机可用以下命令检查页面、静态资源和安全响应头：

```sh
curl -fI http://127.0.0.1:8100/
curl -fI http://127.0.0.1:8100/styles.css
curl -fI http://127.0.0.1:8100/script.js
curl -fI http://127.0.0.1:8100/icon.svg
```

如果宿主机的 8100 端口已被占用，可以在项目根目录的 `.env` 中添加 `SUDOKU_PORT=8101`，然后重新执行启动命令。浏览器改用对应端口。

停止并移除容器：

```sh
docker compose -f docker/compose.yaml down
```

## 仅使用 Docker 部署

在项目根目录构建并启动镜像：

```sh
docker build -f docker/Dockerfile -t chirophy/sudoku-game:latest .
docker run -d --name sudoku --restart unless-stopped \
  --read-only --tmpfs /tmp:size=16M,noexec,nosuid --tmpfs /var/cache/nginx:size=16M,noexec,nosuid \
  --cap-drop ALL --security-opt no-new-privileges:true \
  -p 8100:8080 chirophy/sudoku-game:latest
```

如果目标服务器无法拉取基础镜像，可以在有网络且目标架构一致的 Docker 环境中执行上面的构建命令，再导出镜像：

```sh
docker image save -o sudoku-game-latest.tar chirophy/sudoku-game:latest
```

把归档复制到目标服务器，导入后启动：

```sh
docker image load -i sudoku-game-latest.tar
docker run -d --name sudoku --restart unless-stopped -p 8100:8080 chirophy/sudoku-game:latest
```
