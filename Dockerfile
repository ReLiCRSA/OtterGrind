# Otter Grind — game + leaderboard server
FROM node:22-alpine

WORKDIR /app

# install dependencies first (layer cache: code changes skip the npm step)
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# app code
COPY server.js ./
COPY public ./public

# leaderboard data lives in a volume; pre-create it owned by the runtime user
RUN mkdir -p data && chown -R node:node /app
ENV PORT=3003
EXPOSE 3003

USER node
CMD ["node", "server.js"]