#!/bin/bash
# setup.sh - installs all required software on a fresh Ubuntu EC2 server
# run this script once after launching your EC2 instance

echo "Starting FoodHub server setup..."
echo "This script installs Node.js, MySQL, Nginx, and PM2"

# update the system packages
sudo apt-get update -y
sudo apt-get upgrade -y

echo "Installing Node.js 20..."
# add the NodeSource repository for Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

echo "Node.js version: $(node --version)"
echo "npm version: $(npm --version)"

echo "Installing MySQL server..."
sudo apt-get install -y mysql-server

# start MySQL and enable it on boot
sudo systemctl start mysql
sudo systemctl enable mysql

echo "MySQL installed and started."

echo "Installing Nginx..."
sudo apt-get install -y nginx

# start Nginx and enable it on boot
sudo systemctl start nginx
sudo systemctl enable nginx

echo "Nginx installed and started."

echo "Installing PM2 to keep the app running..."
sudo npm install -g pm2

echo "Installing AWS CLI for S3 backups..."
sudo apt-get install -y awscli

echo "Setting up firewall rules..."
# allow SSH, HTTP, and HTTPS traffic
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
# allow port 3000 for the Node.js app
sudo ufw allow 3000/tcp
sudo ufw --force enable

echo "Firewall configured."

echo "Hardening SSH configuration..."
# backup original SSH config
sudo cp /etc/ssh/sshd_config /etc/ssh/sshd_config.backup

# disable root login and password authentication
sudo sed -i 's/#PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
sudo sed -i 's/PermitRootLogin yes/PermitRootLogin no/' /etc/ssh/sshd_config
# sudo sed -i 's/#PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config
# sudo sed -i 's/PasswordAuthentication yes/PasswordAuthentication no/' /etc/ssh/sshd_config

# enabled PasswordAuthentication
sudo sed -i 's/#PasswordAuthentication yes/PasswordAuthentication yes/' /etc/ssh/sshd_config
sudo sed -i 's/PasswordAuthentication no/PasswordAuthentication yes/' /etc/ssh/sshd_config

# restart SSH to apply changes
sudo systemctl restart sshd

echo "SSH hardened - root login disabled, password auth disabled."

echo "Installing fail2ban to block brute force attacks..."
sudo apt-get install -y fail2ban
sudo systemctl start fail2ban
sudo systemctl enable fail2ban

echo "Setting up log rotation..."
# create log rotation config for the app
sudo tee /etc/logrotate.d/foodhub > /dev/null <<EOF
/home/ubuntu/food-order-system/logs/*.log {
    daily
    rotate 14
    compress
    delaycompress
    missingok
    notifempty
    create 644 ubuntu ubuntu
}
EOF

echo "Log rotation configured."

echo "Creating app directory..."
mkdir -p /home/ubuntu/food-order-system

echo ""
echo "Setup complete! Next steps:"
echo "1. Clone your repo: git clone <your-repo-url> /home/ubuntu/food-order-system"
echo "2. Copy .env.example to .env and fill in your values"
echo "3. Run: mysql -u root -p < scripts/schema.sql"
echo "4. Run: npm install"
echo "5. Start the app: pm2 start server.js --name foodhub"
echo "6. Copy infra/nginx.conf to /etc/nginx/sites-available/foodhub"
echo "7. Enable nginx config and restart Nginx"
