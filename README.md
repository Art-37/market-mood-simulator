# MarketSimulator

A Java multi-agent stock market simulation for the stock **Herlads** (initial price `150.00`, fair price `125.00`), paired with a lightweight, zero-dependency **Material 3 Expressive** web frontend.

All original simulation `.java` files are kept untouched inside `src/MarketSimulator/` to match their `package MarketSimulator;` declaration.

## Features

- **Guided 2-step setup**:
  1. Configure **Traders per type** and **Starting cash** (with quick-select presets).
  2. Choose the **Number of days** and playback speed (`Slow`, `Normal`, `Fast`, `Instant`).
- **Live simulation streaming**: Uses Server-Sent Events (`/api/simulate`) to stream each day from `Market.runDay()` as it executes.
- **Real-time charts**: Interactive **Stock Price Trajectory** line chart (with fair price reference line and hover tooltips) and **Daily Order Flow** bar chart (buyers vs. sellers).
- **Sortable results table**: Displays the final parsed output of `Market.marketResult()` with rank badges and relative net-worth bars.
- **Zero external dependencies**: Powered solely by the JDK's built-in `com.sun.net.httpserver.HttpServer` and vanilla HTML/CSS/JS.

## Project Structure

```text
MarketSimulator/
├── src/
│   └── MarketSimulator/
│       ├── Action.java
│       ├── ContrarianTrader.java
│       ├── HerdTrader.java
│       ├── LossAverseTrader.java
│       ├── Main.java
│       ├── Market.java
│       ├── MarketSnapshot.java
│       ├── OverConfidentTrader.java
│       ├── PanicTrader.java
│       ├── RandomTrader.java
│       ├── RationalTrader.java
│       ├── Stock.java
│       ├── Trader.java
│       └── SimulatorServer.java    # Built-in HTTP/SSE backend bridge
├── web/
│   ├── index.html                  # Frontend markup
│   ├── style.css                   # Material 3 Expressive theme
│   └── app.js                      # Live charts, controls & SSE client
├── out/                            # Compiled .class files
├── run.bat                         # One-click Windows compile & launch script
└── README.md
```

## Requirements

- **JDK 17+** (uses Java switch expressions and text/record-era APIs; built and tested with OpenJDK 25).

## Quick Start (Web Frontend)

### Windows (`run.bat`)
Double-click `run.bat` or run it from PowerShell:

```powershell
.\run.bat
```

This compiles `src/MarketSimulator/*.java` into `out/`, starts `MarketSimulator.SimulatorServer` on `http://127.0.0.1:8080`, and opens it in your browser.

### Manual Run
```powershell
mkdir out
javac -d out src/MarketSimulator/*.java
java -cp out MarketSimulator.SimulatorServer 8080
```

Then open [http://127.0.0.1:8080](http://127.0.0.1:8080).

## Run Original CLI

To run the original console simulation (`TRADER_PER_TYPE = 20`, `STARTING_CASH = 5000`, `30` days):

```powershell
javac -d out src/MarketSimulator/*.java
java -cp out MarketSimulator.Main
```

## Trader Archetypes

Each trader starts with the configured cash and **20 shares** of `Herlads`.

| Trader Type | Strategy |
| :--- | :--- |
| **RationalTrader** | Buys below fair price (`125`), sells above it. |
| **HerdTrader** | Follows the previous day's majority (buys if buyers > sellers, else sells). |
| **ContrarianTrader** | Bets against the previous day's majority. |
| **LossAverseTrader** | Buys if holding 0 shares; sells when price reaches `+5%` above its buy price. |
| **OverConfidentTrader** | Buys up to 5 attempts based on win streak; sells outside `±5%` of buy price. |
| **PanicTrader** | Buys if holding 0 shares; sells whenever price drops below its last sold price. |
| **RandomTrader** | Randomly picks `BUY`, `SELL`, or `HOLD` each day. |

## API Endpoints

| Endpoint | Method | Description |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Health check returning `{"status":"ok"}`. |
| `/api/simulate` | `GET` | SSE stream running a simulation. Query params: `tradersPerType`, `startingCash`, `days`, `delayMs`. Emits `init`, `day`, `result`, and `done` events. |

## Note

Because the original Java source files were intentionally left unchanged, the **Final Market Result** table shows the exact values printed by `Market.marketResult()` (which currently calls `trader.getNetWorth(lastBuyers)` rather than passing the stock's final price).
