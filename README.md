# Yaskaara · Business Ledger

A lightweight, offline-first business ledger for a clothing/textile manufacturer selling across online marketplaces (Meesho, Flipkart, Myntra, Ajio, Amazon) and offline/wholesale.

## Features
- **Overview dashboard** — KPIs, income-vs-expense chart, payout share, recent activity, pending repayments
- **Investments & loans** — capital, borrowing and repayments with per-person outstanding balances
- **Expenses** — per-platform and general spend, categorized
- **Payouts & income** — marketplace/wholesale settlements by month
- **Selling & Purchase bills** — line-item invoices with PDF, Print and WhatsApp/SMS share
- **Customers & Products** — master records with live stock tracking
- **Data** — JSON backup/restore and full multi-sheet Excel export; light/dark theme; mobile-responsive

## Tech
Plain HTML/CSS/JavaScript — no build step. Libraries via CDN: Chart.js, SheetJS (xlsx), html2pdf, Lucide. Data is stored in the browser's `localStorage`.

## Run locally
Open `index.html` in a browser, or serve the folder with any static server.

## Deployment
Hosted as a static site on GitHub Pages.
