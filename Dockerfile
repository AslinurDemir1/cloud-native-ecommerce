FROM node:20-alpine

RUN apk add --no-cache bash

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY src ./src
COPY database ./database
COPY scripts ./scripts
COPY public ./public

RUN chown -R node:node /app && chmod +x scripts/docker-entrypoint.sh

ENV NODE_ENV=production
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

USER node
ENTRYPOINT ["bash", "scripts/docker-entrypoint.sh"]
