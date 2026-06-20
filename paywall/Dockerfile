# Minimal runtime: tsx runs the TS directly (no build step needed for a tiny service).
FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install --no-audit --no-fund

COPY tsconfig.json ./
COPY src ./src
COPY client ./client

ENV PORT=8787
EXPOSE 8787

CMD ["npx", "tsx", "src/server.ts"]
