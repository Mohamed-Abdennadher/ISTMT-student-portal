# ---- Back Office Web Dockerfile ----
# Vite React dev server on Alpine

FROM node:22-alpine

WORKDIR /app

# Copy dependency manifests first (layer caching)
COPY package.json package-lock.json ./

# Install all dependencies (dev deps needed for Vite)
RUN npm ci && npm cache clean --force

# Copy application source
COPY index.html ./
COPY tsconfig.json ./
COPY vite.config.ts ./
COPY src/ ./src/

EXPOSE 5173

# Run Vite dev server bound to all interfaces
CMD ["npx", "vite", "--host", "0.0.0.0", "--port", "5173"]
