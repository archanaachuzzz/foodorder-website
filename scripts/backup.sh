#!/bin/bash
# backup.sh - backs up the MySQL database and uploads it to S3
# this script is meant to be run by cron every night
# add to crontab: 0 2 * * * /home/ubuntu/food-order-system/scripts/backup.sh

# load environment variables from the app's .env file
set -a
source /home/ubuntu/food-order-system/.env
set +a

# set backup folder and filename with current date
BACKUP_DIR="/tmp/foodhub-backups"
DATE=$(date +"%Y-%m-%d_%H-%M-%S")
BACKUP_FILE="foodhub-backup-$DATE.sql"

echo "Starting backup at $DATE"

# create the backup directory if it does not exist
mkdir -p $BACKUP_DIR

# dump the MySQL database to a SQL file
echo "Creating database dump..."
mysqldump -h $DB_HOST -u $DB_USER -p$DB_PASSWORD $DB_NAME > $BACKUP_DIR/$BACKUP_FILE

if [ $? -eq 0 ]; then
    echo "Database dump created: $BACKUP_FILE"
else
    echo "ERROR: Database dump failed!"
    exit 1
fi

# compress the backup file to save storage space
gzip $BACKUP_DIR/$BACKUP_FILE
echo "Compressed backup file."

# upload the compressed backup to S3
echo "Uploading backup to S3..."
aws s3 cp $BACKUP_DIR/$BACKUP_FILE.gz s3://$S3_BUCKET_NAME/backups/$BACKUP_FILE.gz

if [ $? -eq 0 ]; then
    echo "Backup uploaded to S3 successfully."
else
    echo "ERROR: Failed to upload backup to S3!"
    exit 1
fi

# remove the local backup file to free up space
rm $BACKUP_DIR/$BACKUP_FILE.gz
echo "Removed local backup file."

# delete backups older than 30 days from S3
echo "Cleaning up old backups from S3 (older than 30 days)..."
aws s3 ls s3://$S3_BUCKET_NAME/backups/ | while read -r line; do
    FILE_DATE=$(echo $line | awk '{print $1}')
    FILE_NAME=$(echo $line | awk '{print $4}')
    FILE_TIMESTAMP=$(date -d "$FILE_DATE" +%s 2>/dev/null || date -j -f "%Y-%m-%d" "$FILE_DATE" +%s)
    CUTOFF=$(date -d "30 days ago" +%s 2>/dev/null || date -v-30d +%s)
    if [ "$FILE_TIMESTAMP" -lt "$CUTOFF" ]; then
        aws s3 rm s3://$S3_BUCKET_NAME/backups/$FILE_NAME
        echo "Deleted old backup: $FILE_NAME"
    fi
done

echo "Backup process completed at $(date)"
