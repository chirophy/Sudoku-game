FROM nginxinc/nginx-unprivileged:stable-alpine

LABEL org.opencontainers.image.title="Sudoku Game" \
      org.opencontainers.image.version="v1.0.2"

COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html styles.css script.js icon.svg /usr/share/nginx/html/

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
