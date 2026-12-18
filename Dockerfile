FROM node:24-bookworm-slim
WORKDIR /app
COPY index.html ./
COPY demo/server.mjs ./demo/
USER node
ENV NM_PROXY=1
EXPOSE 8787
CMD ["node","demo/server.mjs"]
