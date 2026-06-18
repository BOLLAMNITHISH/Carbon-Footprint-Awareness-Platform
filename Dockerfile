# Use standard Node.js slim image
FROM node:20-slim

# Set container working directory
WORKDIR /usr/src/app

# Copy dependency catalogs
COPY package*.json ./

# Install production libraries
RUN npm ci --only=production

# Copy core assets and modules
COPY . .

# Run on port 8080 by default
EXPOSE 8080

# Execute server boot command
CMD [ "node", "server.js" ]
