#!/bin/bash
# Backup database.sqlite to timestamped archive
# Usage: ./backup.sh [backup_dir]

BACKUP_DIR="${1:-.}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
SOURCE="./database.sqlite"
DEST="$BACKUP_DIR/database_$TIMESTAMP.sqlite"

if [ ! -f "$SOURCE" ]; then
  echo "Database file not found: $SOURCE"
  exit 1
fi

cp "$SOURCE" "$DEST"
echo "Backup created: $DEST"

# Optional: keep only last 30 days of backups
find "$BACKUP_DIR" -name "database_*.sqlite" -mtime +30 -delete
