# Follows Lab 6 (v2 - optimized & secure): pinned slim base, cached dependency layer,
# .dockerignore keeps secrets out, non-root user, HEALTHCHECK, exec-form CMD.
FROM node:20-slim

WORKDIR /app
ENV NODE_ENV=production

# Copy package files first so dependency installation stays cached
COPY package*.json ./
RUN npm ci --omit=dev

# Copy the application source code last
COPY src ./src

# Document the port the API listens on
EXPOSE 3000

# Run as the built-in non-root user instead of root
USER node

# Periodically verify the API responds (-slim has no curl/wget, so use Node's fetch)
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"]

# Exec form (JSON array) for clean shutdowns
CMD ["node", "src/index.js"]
