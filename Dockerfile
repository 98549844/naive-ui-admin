# 新 UI（naive-ui-admin）镜像：Node 构建 + Nginx 托管
# 构建：docker build -t ace-ui:v1 .
# 说明：dist 打进镜像；后端接口由同容器内 nginx 反代到 application:8090

# ---------- 构建阶段 ----------
FROM node:20-alpine AS build
WORKDIR /app

RUN corepack enable

# 先只拷依赖清单，利用镜像层缓存
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# 再拷源码构建（.env.production 中 VITE_USE_MOCK 必须为 false）
COPY . .
RUN pnpm build

# ---------- 运行阶段 ----------
FROM nginx:alpine

# 站点配置：静态文件 + /naive /rest /ace /doc.html 等反代到后端
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
