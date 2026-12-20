FROM node:22-bookworm
WORKDIR /app
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
COPY package.json ./
RUN npm install --omit=dev && npx playwright install --with-deps chromium && npm cache clean --force
COPY backend ./backend
COPY docs ./docs
ENV PORT=8787
ENV NODE_ENV=production
USER node
EXPOSE 8787
CMD ["node","backend/server.mjs"]
