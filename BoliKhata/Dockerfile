
FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy application source
COPY . .

# Build the Next.js application
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
ENV HOSTNAME=0.0.0.0

RUN npm run build

# Next.js application port
EXPOSE 3000

# Start the actual application
CMD ["npm", "run", "start", "--", "-H", "0.0.0.0"]
