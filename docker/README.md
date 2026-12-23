# 数独游戏 Docker 部署

当前游戏镜像标记为 `sudoku-game:v1.0.1`。镜像使用 Nginx 的 `stable-alpine` 基础镜像提供静态页面。[Nginx 官方镜像](https://hub.docker.com/_/nginx)

## 使用 Docker Compose 部署

将 `docker/` 文件夹和项目根目录的 `index.html`、`styles.css`、`script.js`、`icon.svg` 复制到装有 Docker 和 Docker Compose 的服务器，保持原目录结构。在项目根目录运行以下命令。

```sh
docker compose -f docker/compose.yaml up -d --build
docker compose -f docker/compose.yaml ps
```

启动后，在浏览器访问 `http://服务器IP:8100/`。在服务器本机可用以下命令检查页面和静态资源的 HTTP 响应。

```sh
curl -fI http://127.0.0.1:8100/
curl -fI http://127.0.0.1:8100/styles.css
curl -fI http://127.0.0.1:8100/script.js
curl -fI http://127.0.0.1:8100/icon.svg
```

如果宿主机的 8100 端口已被占用，可以在项目根目录的 `.env` 中添加 `SUDOKU_PORT=8101`，然后重新执行启动命令。浏览器改用对应端口。

停止并移除容器。

```sh
docker compose -f docker/compose.yaml down
```

## 仅使用 Docker 部署

在项目根目录构建并启动镜像。

```sh
docker build -f docker/Dockerfile -t sudoku-game:v1.0.1 .
docker run -d --name sudoku-game --restart unless-stopped -p 8100:80 sudoku-game:v1.0.1
```

如果目标服务器无法拉取基础镜像，可以在有网络且目标架构一致的 Docker 环境中执行上面的构建命令，再导出镜像。

```sh
docker image save -o sudoku-game-v1.0.1.tar sudoku-game:v1.0.1
```

把归档复制到目标服务器，导入后启动。

```sh
docker image load -i sudoku-game-v1.0.1.tar
docker run -d --name sudoku-game --restart unless-stopped -p 8100:80 sudoku-game:v1.0.1
```
