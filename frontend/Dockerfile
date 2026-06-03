# 멀티스테이지: node 빌드 → nginx 정적 서빙
FROM node:20.8.1-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
# 검증 대상 기본값을 도커 내부 서비스명으로 주입 (백엔드 컨테이너가 도달 가능한 주소)
ARG VITE_DEFAULT_BASE_URL=http://mock-target:8002
ENV VITE_DEFAULT_BASE_URL=$VITE_DEFAULT_BASE_URL
RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
