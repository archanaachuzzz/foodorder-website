#!/bin/bash
# deploy.sh - pulls the latest code from GitHub and restarts the app
# run this on the EC2 server whenever you want to update the application

APP_DIR="/home/ubuntu/food-order-system"

echo "Starting deployment at $(date)"

# go to the app directory
cd $APP_DIR

# pull latest code from GitHub
echo "Pulling latest code from GitHub..."
git pull origin main

if [ $? -ne 0 ]; then
    echo "ERROR: Git pull failed!"
    exit 1
fi

echo "Installing dependencies..."
npm install --production

if [ $? -ne 0 ]; then
    echo "ERROR: npm install failed!"
    exit 1
fi

echo "Migrating food images to S3..."
node scripts/migrate-images-to-s3.js

echo "Restarting application with PM2..."
pm2 restart foodhub

if [ $? -ne 0 ]; then
    # if restart fails try starting fresh
    echo "PM2 restart failed, trying to start fresh..."
    pm2 start server.js --name foodhub
fi

# save PM2 process list so it survives reboots
pm2 save

echo "Reloading Nginx..."
sudo systemctl reload nginx

echo "Deployment finished at $(date)"
echo "App is running at http://$(curl -s http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || echo 'your-ec2-ip')"
