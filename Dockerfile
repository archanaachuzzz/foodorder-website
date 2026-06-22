# Dockerfile - builds a Docker image for the FoodHub application

# use the official Node.js 20 image as base
FROM node:20-alpine

# set the working directory inside the container
WORKDIR /app

# copy package.json and package-lock.json first
# this way Docker can cache the npm install layer
COPY package*.json ./

# install only production dependencies
RUN npm install --production

# copy the rest of the application files
COPY . .

# create the logs directory
RUN mkdir -p logs

# expose port 3000 so it can be accessed outside the container
EXPOSE 3000

# start the application
CMD ["node", "server.js"]
