FROM node:22-alpine

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY index.html ./
COPY tsconfig*.json vite.config.ts ./
COPY src ./src

EXPOSE 8011
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]
