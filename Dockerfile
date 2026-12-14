# Stage 1: Build frontend assets with Vite
FROM node:20-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm ci --no-audit --no-fund

COPY index.html vite.config.js ./
COPY src ./src
RUN npm run build

# Stage 2: Production runtime serving dist/ and api/*
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

COPY package.json package-lock.json* ./
RUN npm ci --omit=dev --no-audit --no-fund

COPY server.js ./
COPY api ./api
COPY --from=builder /app/dist ./dist

EXPOSE 3000
CMD ["node", "server.js"]
