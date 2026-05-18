FROM node:18-alpine
WORKDIR /app

# install dependencies
COPY package.json package-lock.json* ./
RUN npm install --production || true

# copy source
COPY . .

EXPOSE 3000
CMD ["node", "src/index.js"]
