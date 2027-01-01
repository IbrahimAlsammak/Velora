#!/usr/bin/env bash
# Makes the laptop an exact copy of the LIVE shop (products, orders, customers, photos),
# so new features can be tried on real data before they go live.
#
# Run it in Git Bash from the project folder, with the laptop backend STOPPED:
#     bash scripts/copy-live-to-laptop.sh
#
# 1. backs up the laptop's current database + photos (Desktop\Velora local test backup\...)
# 2. downloads the live database + photos from the server (read only - the live site is not changed)
# 3. replaces the laptop's database + photos with them
# The laptop MySQL password is read from application-secrets.properties and never printed.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SERVER="root@159.69.111.42"
SSH_KEY="$HOME/.ssh/velora_azure"
MYSQL_BIN="/c/Program Files/MySQL/MySQL Server 8.0/bin"
SECRETS="$ROOT/backend/src/main/resources/application-secrets.properties"
BACKUP_DIR="$HOME/Desktop/Velora local test backup/before-live-copy-$(date +%Y-%m-%d_%H-%M-%S)"

if netstat -ano 2>/dev/null | grep -q ":8080 .*LISTENING"; then
  echo "The laptop backend is still running (port 8080). Stop it first, then run this again."
  exit 1
fi

WORK="$(mktemp -d)"
CNF="$WORK/local.cnf"
trap 'rm -rf "$WORK"' EXIT   # temp files (incl. the password file and customer data) are always deleted

# MySQL login file for the laptop database (password not shown anywhere)
pw="$(grep '^spring.datasource.password=' "$SECRETS" | cut -d= -f2- | tr -d '\r')"
printf '[client]\nuser=root\npassword="%s"\nhost=localhost\n' "$pw" > "$CNF"
unset pw
CNF_WIN="$(cygpath -w "$CNF")"

echo "1/3 Backing up the laptop data to: $BACKUP_DIR"
[ -e "$BACKUP_DIR" ] && { echo "Backup folder already exists - wait a second and run again."; exit 1; }
mkdir -p "$BACKUP_DIR"
"$MYSQL_BIN/mysqldump.exe" --defaults-extra-file="$CNF_WIN" --single-transaction --no-tablespaces velora > "$BACKUP_DIR/laptop-db.sql"
[ -d "$ROOT/backend/uploads" ] && cp -r "$ROOT/backend/uploads" "$BACKUP_DIR/uploads"

echo "2/3 Downloading the live database and photos..."
SSH=(ssh -i "$SSH_KEY" -o BatchMode=yes -o ConnectTimeout=15 "$SERVER")
"${SSH[@]}" "cd /opt/velora && docker compose exec -T mysql sh -c 'exec mysqldump -uroot -p\"\$MYSQL_ROOT_PASSWORD\" --single-transaction --no-tablespaces velora 2>/dev/null' | gzip" > "$WORK/live-db.sql.gz"
"${SSH[@]}" "cd /opt/velora && docker compose exec -T backend tar czf - -C /app/uploads ." > "$WORK/live-uploads.tar.gz"
gzip -dc "$WORK/live-db.sql.gz" | tail -1 | grep -q "Dump completed" || { echo "The live database download is incomplete - nothing was changed."; exit 1; }

echo "3/3 Putting the live copy on the laptop..."
"$MYSQL_BIN/mysql.exe" --defaults-extra-file="$CNF_WIN" -e "DROP DATABASE IF EXISTS velora; CREATE DATABASE velora CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
gzip -dc "$WORK/live-db.sql.gz" | "$MYSQL_BIN/mysql.exe" --defaults-extra-file="$CNF_WIN" velora
rm -rf "$ROOT/backend/uploads"
mkdir -p "$ROOT/backend/uploads"
(cd "$ROOT/backend/uploads" && tar --force-local -xzf "$(cygpath -w "$WORK/live-uploads.tar.gz")")

"$MYSQL_BIN/mysql.exe" --defaults-extra-file="$CNF_WIN" velora -e \
  "SELECT (SELECT COUNT(*) FROM products) AS products, (SELECT COUNT(*) FROM categories) AS categories, (SELECT COUNT(*) FROM orders) AS orders;"
echo "Photos: $(ls "$ROOT/backend/uploads" | wc -l)"
echo "Done - the laptop is now a copy of the live shop. Start the backend again."
