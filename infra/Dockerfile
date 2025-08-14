# Simple dockerfile for backend
FROM node:18-alpine
WORKDIR /app
COPY backend/package.json backend/package-lock.json ./
RUN npm install --only=prod
COPY backend/src ./src
EXPOSE 3000
CMD ["node", "src/index.js"]
