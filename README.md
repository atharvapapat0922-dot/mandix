# MandiX – Grocery & Vegetable Stock Market

A stock-market style web app for grocery, vegetable, fruit and dairy prices.

**Stack:** HTML, CSS, JavaScript (frontend) · PHP + SQLite (backend API)

## Features
- Live price board with auto-refresh (every 10 s), scrolling ticker
- Gainers / losers, market mood (bullish / bearish)
- Search, category filter, sortable columns, ★ watchlist (saved in browser)
- Sparkline per item and full price-history chart (click a row)
- Admin panel: login, update a price, add a new item
- Prices are simulated by the backend (random walk) so the market keeps moving

## Project structure
```
mandix/
├── index.html            # public market page
├── admin.html            # admin page
├── assets/
│   ├── css/style.css
│   └── js/app.js, admin.js
├── api/                  # PHP backend (JSON)
│   ├── config.php        # admin login + settings
│   ├── db.php            # SQLite setup, seed data, price simulation
│   ├── prices.php        # GET all items with latest price/change
│   ├── history.php       # GET price history for one item
│   ├── login.php / logout.php / session.php
│   ├── update_price.php  # POST (admin)
│   └── add_item.php      # POST (admin)
└── data/                 # SQLite DB is auto-created here
```

## Run locally
Requirements: PHP 7.4+ with the `pdo_sqlite` extension.

```bash
php -S localhost:8000
```
Open http://localhost:8000. The database and sample data are created automatically on first load.

Admin: http://localhost:8000/admin.html — default login `admin` / `admin123`
(**change it in `api/config.php`**).

## Push to GitHub
```bash
git init
git add .
git commit -m "Initial commit: MandiX grocery & vegetable stock market"
git branch -M main
git remote add origin https://github.com/<your-username>/mandix.git
git push -u origin main
```

## Ideas for next steps
- Connect real mandi / APMC price data (e.g. data.gov.in API) instead of simulation
- Replace SQLite with MySQL; add user accounts and price alerts
- Hash the admin password and add CSRF tokens before going public
