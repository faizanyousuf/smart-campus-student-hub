# Deploy the whole app on one free Oracle Cloud VM

One server, one `docker compose up`. MySQL, the Spring Boot API, and the React app (served by Caddy with free HTTPS) all run on a single **Oracle Cloud Always Free** ARM VM. No separate database/frontend/backend accounts.

## What you get (free forever)

- **2 ARM cores / 12 GB RAM** (Ampere A1 `VM.Standard.A1.Flex`)
- 200 GB block storage, generous monthly egress
- A credit card is required to create the account, but **nothing is charged** while you stay inside the Always Free limits.

> Oracle occasionally reports "out of capacity" for ARM instances. Retry later, try another region, or use 1 OCPU / 6 GB temporarily.

---

## Step 0 — Push the latest code from your machine

The VM clones from GitHub, so commit and push first:

```bash
cd /home/faizanusuf/Desktop/rebuild/smart-campus
git add -A
git commit -m "Add single-VM Oracle deployment stack"
git push origin main
```

---

## Step 1 — Create the VM

1. Sign up at https://cloud.oracle.com.
2. **Compute → Instances → Create instance**.
3. Name: `smart-campus`.
4. Image: **Ubuntu 24.04 (aarch64 / ARM)** — pick an ARM image, not AMD.
5. Shape: **VM.Standard.A1.Flex**, set **2 OCPU / 12 GB RAM** (1/6 also works).
6. Boot volume: 50 GB (within the free allowance).
7. Save the SSH keypair when prompted (or upload your public key).
8. Create, then note the **Public IP address**.

---

## Step 2 — Open ports

In the instance → **VNIC → Default Security List → Ingress Rules**, add:

| Rule | Source | Port |
|---|---|---|
| TCP | `0.0.0.0/0` (and `::/0`) | **80** |
| TCP | `0.0.0.0/0` (and `::/0`) | **443** |
| TCP | your own IP | **22** |

Also allow inbound ICMP for `ping` (optional).

---

## Step 3 — Point a free domain at the VM (for HTTPS)

Caddy gets a free certificate automatically, but it needs a real domain.

Easiest: **https://www.duckdns.org** → create a subdomain (e.g. `mycampus`) → set its IP to your VM's public IP. Note the token.

For a dynamic IP, add an updater on the VM:

```bash
mkdir -p ~/duckdns
cat > ~/duckdns/update.sh <<'EOF'
#!/bin/sh
echo url="https://www.duckdns.org/update?domains=mycampus&token=YOUR_TOKEN&ip=" | curl -k -o ~/duckdns/duck.log -K -
EOF
chmod +x ~/duckdns/update.sh
(crontab -l 2>/dev/null; echo "*/5 * * * * ~/duckdns/update.sh >/dev/null 2>&1") | crontab -
```

Your site will be `https://mycampus.duckdns.org`.

> Testing without a domain? Set `SITE_ADDRESS=:80` and `APP_CORS_ALLOWED_ORIGIN_PATTERNS=http://<VM_IP>` — plain HTTP, no certificate.

---

## Step 4 — Install Docker on the VM

SSH in: `ssh ubuntu@<PUBLIC_IP>`

```bash
sudo apt update
sudo apt install -y ca-certificates curl
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker ubuntu
```

Reconnect SSH so the group change applies, then verify `docker compose version`.

---

## Step 5 — Configure the app

```bash
git clone https://github.com/faizanyousuf/smart-campus-student-hub.git ~/smart-campus
cd ~/smart-campus
cp .env.example .env
nano .env
```

Set these values:

```
SITE_ADDRESS=mycampus.duckdns.org
APP_CORS_ALLOWED_ORIGIN_PATTERNS=https://mycampus.duckdns.org
MYSQL_DATABASE=smart_campus_hub
MYSQL_USER=smartcampus
MYSQL_PASSWORD=<strong password>
MYSQL_ROOT_PASSWORD=<different strong password>
APP_JWT_SECRET=<output of: openssl rand -base64 48>
APP_BOOTSTRAP_ADMIN_EMAIL=admin@yourcampus.edu
APP_BOOTSTRAP_ADMIN_PASSWORD=<strong password>
APP_BOOTSTRAP_ADMIN_FULL_NAME=Campus Admin
```

Generate the JWT secret with `openssl rand -base64 48`.

---

## Step 6 — Start everything

```bash
cd ~/smart-campus
docker compose up -d --build
```

First boot builds the backend and frontend images (a few minutes). Watch it:

```bash
docker compose ps
docker compose logs -f api
```

Look for `Bootstrap admin created: admin@yourcampus.edu`. The MySQL container loads `schema.sql` automatically on its first start — you do **not** do it manually.

---

## Step 7 — Verify and use

```bash
curl -s https://mycampus.duckdns.org/api/health
# -> Smart Campus API is running
```

1. Open `https://mycampus.duckdns.org` in a browser.
2. Sign in with the bootstrap admin email/password.
3. Remove the bootstrap password from `.env`, then apply:
   ```bash
   nano .env          # delete the APP_BOOTSTRAP_ADMIN_PASSWORD line
   docker compose up -d
   ```
4. Faculty register normally → admin promotes them in **Users** → they log out/in once. Role changes take effect immediately, no restart.

---

## Routine operations

**Deploy code changes**

```bash
cd ~/smart-campus
git pull
docker compose up -d --build
```

**Backup the database**

```bash
set -a; . ./.env; set +a
docker compose exec -T db mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" > backup-$(date +%F).sql
```

**Restore**

```bash
docker compose exec -T db mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < backup-YYYY-MM-DD.sql
```

**Logs / restart**

```bash
docker compose logs -f api web
docker compose restart
```

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| Can't reach site | Confirm ports 80/443 ingress rules and that the domain's IP is correct (`dig +short mycampus.duckdns.org`). |
| Caddy certificate error | `SITE_ADDRESS` must match the domain exactly; ports 80 **and** 443 must be open. Check `docker compose logs web`. |
| API won't start | `docker compose logs api` — usually a missing/short `APP_JWT_SECRET` or DB password mismatch. |
| "Out of capacity" on VM creation | Retry later, choose another region, or use 1 OCPU / 6 GB. |
| Build fails on boot volume | Remove old images: `docker system prune -a`, then rebuild. |
| Local MySQL client access | Port 3306 is bound to `127.0.0.1` on the VM — use an SSH tunnel. |

---

## Why this is one place

| Before | Now |
|---|---|
| Vercel (frontend) + Render (backend) + Aiven (DB) | One Oracle VM: Caddy + Spring Boot + MySQL in one `docker compose` file |
| 3 accounts, 3 dashboards, 3 sets of secrets | 1 server, one `.env` |
| Aiven/PlanetScale free tiers are gone | Oracle Always Free is genuinely free forever |

## Useful links

| What | Link |
|---|---|
| Oracle Cloud free signup | https://www.oracle.com/cloud/free/ |
| OCI Console (login) | https://cloud.oracle.com/ |
| Always Free resources / limits | https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm |
| Create a Linux instance | https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/launchinginstance.htm |
| First Linux instance tutorial | https://docs.oracle.com/en-us/iaas/Content/GSG/Reference/overviewworkflow.htm |
| VCN quickstart (network setup) | https://docs.oracle.com/en-us/iaas/Content/Network/Tasks/quickstartnetworking.htm |
| Security list / ingress rules | https://docs.oracle.com/en-us/iaas/Content/Network/Concepts/securitylists.htm |
| SSH keys for Linux instances | https://docs.oracle.com/en-us/iaas/Content/Compute/Tasks/managingkeypairs.htm |
| Available regions | https://www.oracle.com/cloud/data-regions.html |
| Docker install on Ubuntu | https://docs.docker.com/engine/install/ubuntu/ |
| Docker Compose docs | https://docs.docker.com/compose/ |
| Free domain (DuckDNS) | https://www.duckdns.org/ |
| Free domain / DNS (Cloudflare) | https://dash.cloudflare.com/ |
| Caddy automatic HTTPS | https://caddyserver.com/docs/automatic-https |
| Caddyfile reference | https://caddyserver.com/docs/caddyfile |
