#!/bin/sh
# Runs once, only when the MySQL data volume is empty.
set -eu

mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /deploy/schema.sql
echo "Smart Campus schema loaded into $MYSQL_DATABASE"
