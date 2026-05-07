# Èkó Street — Ubuntu Server Deployment Guide

## Architecture Overview

```
Ubuntu Server
├── nginx                    (reverse proxy, SSL termination)
│   └── eko-street.com → localhost:3000
├── PostgreSQL               (Payload CMS database)
├── Node.js 20 (via nvm)
│   └── Next.js + Payload    (port 3000, managed by PM2)
├── PM2                      (process manager, auto-restart)
└── Certbot                  (Let's Encrypt SSL)
```

Everything runs on the same server. The only external services are:
- PayPal (payment processing)
- Resend (transactional email)
- Anthropic API (chilli insights)

---

## 1. Prerequisites

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install required system packages
sudo apt install -y curl git nginx postgresql postgresql-contrib certbot python3-certbot-nginx
```

---

## 2. Node.js 20 (via nvm)

```bash
# Install nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
source ~/.bashrc

# Install and use Node.js 20 LTS
nvm install 20
nvm use 20
nvm alias default 20

# Install PM2 globally
npm install -g pm2
```

---

## 3. PostgreSQL Database

```bash
# Start PostgreSQL
sudo systemctl enable postgresql
sudo systemctl start postgresql

# Create database and user
sudo -u postgres psql <<EOF
CREATE USER ekostreet WITH PASSWORD 'choose-a-strong-password';
CREATE DATABASE ekostreet OWNER ekostreet;
GRANT ALL PRIVILEGES ON DATABASE ekostreet TO ekostreet;
EOF
```

---

## 4. Deploy the Application

```bash
# Clone the repository
cd /home/www
git clone https://github.com/your-org/eko-street.git
cd eko-street

# Install dependencies
npm install

# Configure environment
cp .env.example .env
nano .env   # Fill in all values — especially PAYLOAD_SECRET and DATABASE_URI
```

`.env` DATABASE_URI should be:
```
DATABASE_URI=postgresql://ekostreet:choose-a-strong-password@localhost:5432/ekostreet
```

```bash
# Run database migrations (creates all Payload tables)
npm run migrate

# Build the Next.js application
npm run build

# Start with PM2
pm2 start npm --name "eko-street" -- start
pm2 save
pm2 startup   # Follow the printed command to auto-start on reboot
```

---

## 5. Nginx Configuration

```bash
sudo nano /etc/nginx/sites-available/eko-street
```

```nginx
server {
    listen 80;
    server_name eko-street.com www.eko-street.com;

    # Redirect all HTTP to HTTPS (Certbot will update this)
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name eko-street.com www.eko-street.com;

    # SSL — managed by Certbot
    ssl_certificate     /etc/letsencrypt/live/eko-street.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/eko-street.com/privkey.pem;
    include             /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam         /etc/letsencrypt/ssl-dhparams.pem;

    # Proxy all requests to Next.js
    location / {
        proxy_pass         http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection 'upgrade';
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Serve uploaded media files directly (bypasses Node.js for performance)
    location /media/ {
        alias /home/www/eko-street/public/media/;
        expires 30d;
        add_header Cache-Control "public, immutable";
    }

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;
    add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;

    # Gzip compression
    gzip on;
    gzip_vary on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml image/svg+xml;
}
```

```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/eko-street /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

---

## 6. SSL Certificate

```bash
# Obtain certificate from Let's Encrypt
sudo certbot --nginx -d eko-street.com -d www.eko-street.com

# Certbot auto-renews. Verify the renewal timer:
sudo systemctl status certbot.timer
```

---

## 7. Create First Admin User

```bash
cd /home/www/eko-street

# Start the dev server briefly to access Payload's first-run setup
# OR use the Payload CLI:
npm run payload -- create-first-user
```

Then visit `https://eko-street.com/admin` and log in.

---

## 8. Seed the Product Catalogue

After logging into the Payload admin panel:

1. Go to **Products** → **Create New**
2. Enter each product from the catalogue below
3. Upload product images to **Media** and attach them

### Initial Product Catalogue

| Product ID | Internal Name       | Display Name                | Price | Ship  | Stock Status   |
|-----------|---------------------|------------------------------|-------|-------|----------------|
| 11001     | ajahShakes100g      | Ajah Shakes 100g Bag         | £4.99 | 0.21  | inStock        |
| 11002     | apapaRoast40ml      | Apapa Roast 40ml Sampler     | £2.99 | 0.21  | wholesaleOnly  |
| 11003     | apapaRoast190ml     | Apapa Roast 190ml Big Jar    | £6.99 | 0.51  | inStock        |
| 11004     | ikoyiBlend40ml      | Ikoyi Blend 40ml Sampler     | £2.99 | 0.21  | inStock        |
| 11005     | ikoyiBlend50ml      | Ikoyi Blend 50ml Pocket Bottle | £4.99 | 0.21 | inStock       |
| 11006     | ikoyiBlend190ml     | Ikoyi Blend 190ml Big Jar    | £6.99 | 0.51  | inStock        |
| 11007     | lagosJam40ml        | Lagos Jam 40ml Sampler       | £2.99 | 0.21  | wholesaleOnly  |
| 11008     | lagosJam190ml       | Lagos Jam 190ml Family Jar   | £6.99 | 0.51  | inStock        |
| 11009     | lekkiMash40ml       | Lekki Mash 40ml Sampler      | £2.99 | 0.21  | inStock        |
| 11010     | lekkiMash190ml      | Lekki Mash 190ml Big Jar     | £6.99 | 0.51  | inStock        |
| 11011     | afrobeatsMix40ml    | Afrobeats Mix 40ml Sampler   | £2.99 | 0.21  | outOfStock     |
| 11012     | afrobeatsMix190ml   | Afrobeats Mix 190ml Family Jar | £6.99 | 0.51 | inStock       |
| 11013     | magodoMix40ml       | Magodo Mix 40ml Sampler      | £2.99 | 0.21  | comingSoon     |
| 11014     | magodoMix190ml      | Magodo Mix 190ml Big Jar     | £6.99 | 0.51  | comingSoon     |
| 11015     | christmasHamper     | Christmas Hamper             | £34.99 | 1.51 | inStock        |
| 11016     | celebrationHamper   | Celebration Hamper           | £34.99 | 1.51 | inStock        |

> **Note:** Magodo Mix (11013/11014) was in `shoppingCartManager.js` but missing
> from `power-pull.js`. This catalogue is the authoritative, reconciled list.

---

## 9. Ongoing Operations

### Deploying Updates

```bash
cd /home/www/eko-street
git pull origin main
npm install
npm run build
pm2 restart eko-street
```

### Adding a New Page

1. Log into `https://eko-street.com/admin`
2. Go to **Pages** → **Create New**
3. Set the slug (e.g. `stockists`) — the page is immediately live at `/stockists`
4. No code changes, no deployment needed

### Adding a New Product

1. Go to **Products** → **Create New**
2. Fill in all fields, upload the product image
3. Set Stock Status to **In Stock**
4. Save — the product appears in the shop immediately
5. No code changes, no deployment needed

### Changing a Price

1. Go to **Products**, click the product
2. Update the Price field → Save
3. Both the storefront and the PayPal backend read this value — no code change needed

### Changing Shipping Rates

1. Go to **Site Settings** → **Shipping Rates**
2. Update the rate → Save
3. Takes effect immediately

### Checking Logs

```bash
pm2 logs eko-street         # Application logs
pm2 monit                   # Live dashboard
sudo journalctl -u nginx -f # Nginx logs
sudo -u postgres psql ekostreet -c "SELECT * FROM orders ORDER BY \"createdAt\" DESC LIMIT 10;"
```

### Database Backup

```bash
# Add to crontab: daily backup at 3am
# crontab -e
# 0 3 * * * pg_dump ekostreet > /home/www/backups/ekostreet-$(date +\%Y\%m\%d).sql

pg_dump ekostreet > /home/www/backups/ekostreet-$(date +%Y%m%d).sql
```

---

## 10. What Was Removed / Replaced

| Removed | Replaced With |
|---------|--------------|
| Perl pixel tracker (`newnigeria.com/cgi-bin/gif*.pl`) | Plausible analytics (single script tag, configured in Site Settings) |
| Hardcoded product catalogue in `shoppingCartManager.js` | `/api/products` endpoint reading from Payload |
| Hardcoded `storeItems` Map in `power-pull.js` | Same `/api/products` endpoint (shared source) |
| Hardcoded shipping Maps in both files | Site Settings → Shipping Rates (editable in CMS) |
| `var orderId = 0` concurrency bug | Orders collection (database row per order) |
| `@paypal/checkout-server-sdk` (deprecated) | `@paypal/paypal-server-sdk` |
| `sendmail` for email | Resend transactional email API |
| EJS template for order emails | Inline HTML template in `confirm-order/route.ts` |
| Hardcoded Anthropic API key in source code | `.env` file only |
| WordPress theme + plugins | Payload CMS collections + Next.js frontend |
