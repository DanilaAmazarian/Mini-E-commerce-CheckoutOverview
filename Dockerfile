FROM node:24-bookworm AS api
WORKDIR /app
COPY package*.json ./
COPY prisma ./prisma
RUN npm ci && npx prisma generate
COPY backend ./backend
COPY frontend ./frontend
COPY tsconfig.json vite.config.ts index.html ./
RUN npm run build
CMD ["sh", "-c", "npx prisma migrate deploy && exec node --import tsx backend/server.ts"]

FROM nginx:alpine AS web
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=api /app/dist /usr/share/nginx/html
