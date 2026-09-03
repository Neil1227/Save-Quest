# SaveQuest · Envelope Savings Challenge

A minimalist, high-contrast, mobile-first Progressive Web App (PWA) and habit tracker designed to make savings challenges engaging, disciplined, and flexible.

---

## 📁 Project Structure

```
├── savings-wheel-app/    # React 18 + TypeScript + Vite PWA (Frontend)
├── savings-wheel-api/    # Laravel 11 REST API & SQLite persistence (Backend)
├── indedx/               # Standalone Vanilla HTML5 / CSS3 / JS prototype
└── README.md
```

---

## 🚀 Features

- **Dynamic Savings Goal & Duration Planner**: Configure any target amount (e.g. ₱5,050, ₱10,000, ₱25,000) and duration (e.g. 30, 50, 100, 365 days). Envelopes dynamically distribute base amounts that sum exactly to the goal down to the last peso.
- **Interactive Rotary Booster Wheel & Editor**: Add, edit, remove, and recolor custom boosters (multipliers like `2x`, percentages like `+10%`, fixed cash additions like `+₱50`, or `Round-Up`).
- **PWA & Offline-First**: Installable to iOS/Android home screen with service worker asset caching, offline fallback, and standalone display.
- **60-30-10 Design Aesthetic**: Ultra-clean pure white background, crisp typography, and high-contrast emerald accent tokens.
- **Always-Visible Navigation Dock**: Centered frosted-glass floating dock on desktop/tablet, sticky native bar on mobile.

---

## 🛠️ Running Locally

### 1. Frontend (React PWA)
```bash
cd savings-wheel-app
npm install
npm run dev
```
Available at: `http://localhost:5173`

### 2. Backend (Laravel API)
```bash
cd savings-wheel-api
composer install
php artisan migrate
php artisan serve
```
Available at: `http://localhost:8000`

### 3. Standalone Prototype
Open `indedx/index.html` directly in any web browser.

---

## 📜 License
MIT License
