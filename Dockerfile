FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY packages/server/package.json packages/server/
COPY packages/sim/package.json packages/sim/
RUN npm install --workspace packages/server --workspace packages/sim
COPY packages ./packages
EXPOSE 8080
CMD ["npx", "tsx", "packages/server/src/main.ts"]
