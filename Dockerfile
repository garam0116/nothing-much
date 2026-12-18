FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node index.html ./
COPY --chown=node:node demo/server.mjs ./demo/
USER node
ENV NM_PROXY=1
EXPOSE 8787
CMD ["node","demo/server.mjs"]
