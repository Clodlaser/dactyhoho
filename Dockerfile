# Stage 1: Build client, server, and native better-sqlite3 addon
FROM node:22-alpine AS builder

RUN apk add --no-cache python3 make g++

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci

COPY shared ./shared
COPY server ./server
COPY client ./client

RUN npm run build
RUN npm prune --omit=dev

# Stage 2: Minimal production runtime
FROM node:22-alpine AS runner

ENV NODE_ENV=production
ENV PORT=3000
ENV DB_PATH=/app/data/dactylo.db
ENV TZ=Europe/Zurich

WORKDIR /app

RUN mkdir -p /app/data

COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/client/dist ./client/dist

EXPOSE 3000

CMD ["node", "server/dist/server/src/index.js"]
