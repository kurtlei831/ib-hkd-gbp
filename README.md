# ib-hkd-gbp

Interactive Brokers (**IBKR**) `GBP.HKD` spot FX buy calculator web app — calculate how much GBP `Quantity` you can buy from your available HKD cash at a target `Limit Price`, including IBKR spot currency commissions.

## Features

- **Real-Time `GBP.HKD` Chart**: Embedded live TradingView chart (`FX_IDC:GBPHKD`) right at the top of the page, with one-click switching between **Area Trend (`走勢圖`)** and **Advanced Candlestick (`專業 K 線`)**, collapse/expand toggle, and automatic Dark/Light theme and `zh-HK`/`EN` locale synchronization.
- **IBKR `GBP.HKD` Order Alignment**:
  - **IBKR Manual Spot FX (Tiered)**: Defaults to **Tier I (`0.20 bps` × Trade Value, `USD 2.00` minimum per order)** with adjustable `USD.HKD` conversion rate and quick presets for Tiers I–IV (`0.20` / `0.15` / `0.10` / `0.08 bps`).
  - **IBKR Auto FX**: Estimates automatic currency conversion markup (`0.03%` / `3 bps`, no separate USD 2 minimum).
  - **Custom & Zero-Fee Modes**: Compare IBKR against banks or custom fee structures.
  - **IDEALPRO vs. Odd Lot Indicator**: Automatically flags whether your GBP order quantity meets IBKR's `20,000 GBP` IDEALPRO standard threshold or routes as an Odd Lot.
  - **Cash-Inclusive vs. Separate Commission**: Avoid negative HKD cash balances in Cash accounts by deducting commission inside your HKD budget.
- **Bilingual Language Pack**: Traditional Chinese (`zh-HK`, default) and English (`en`) via [`i18n.js`](./i18n.js).
- **Light & Dark Mode**: Instant theme toggle with saved preference and matching mobile browser `theme-color`.
- **iPhone Home Screen App Icon (PWA)**: Includes `apple-touch-icon` (`180×180`, `152×152`), `manifest.webmanifest`, and browser favicons for a native-looking Home Screen bookmark logo on iOS Safari.
- **Limit Price Ladder & Scenario Comparison**: Compare nearby limit prices (`±0.05` / `±0.10`) and pin multiple commission/rate scenarios side by side.

## Run Locally

Requires Node.js 20+ (no external npm dependencies):

```bash
npm start
```

Open `http://localhost:8080` in your browser.
