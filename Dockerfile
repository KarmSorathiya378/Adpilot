FROM node:22-bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates ffmpeg fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /var/lib/adpilot \
    && chown node:node /var/lib/adpilot
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY --chown=node:node server.js render.js providers.js feedback.js ./
COPY --chown=node:node public ./public
COPY --chown=node:node scripts ./scripts
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 ADPILOT_DATA_DIR=/var/lib/adpilot
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD ["node","-e","fetch('http://127.0.0.1:3000/api/health').then(r=>{if(!r.ok)process.exit(1)}).catch(()=>process.exit(1))"]
CMD ["node","server.js"]
