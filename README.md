# MarketSimulator

A small Java simulation where 7 different types of traders buy, sell, or hold a single stock (**Herlads**, starting at `150`, fair value `125`) over a set number of days. It also comes with a simple web UI so you can tweak the numbers, watch the price chart update day by day, and check the final average net worth for each trader type in a table.

## How to run it

You'll need JDK 17 or newer installed.

### Web UI (easiest)

On Windows, just double-click `run.bat` or run it from the terminal:

```powershell
.\run.bat
```

It compiles everything into `out/`, starts a local Java server on `http://127.0.0.1:8080`, and opens your browser.

If you prefer running the commands yourself:

```bash
mkdir out
javac -d out src/MarketSimulator/*.java
java -cp out MarketSimulator.SimulatorServer 8080
```

Then visit `http://127.0.0.1:8080`.

### Console version

The original CLI still works the same way (`20` traders per type, `5000` cash, `30` days):

```bash
javac -d out src/MarketSimulator/*.java
java -cp out MarketSimulator.Main
```

## What's inside

- `src/MarketSimulator/` — The Java simulation classes (`Market`, `Stock`, `Trader`, `MarketSnapshot`, `Action`, `Main`), the 7 trader implementations, and `SimulatorServer.java` which serves the frontend and streams each simulated day over SSE.
- `web/` — Plain HTML, CSS, and JS for the frontend (`index.html`, `style.css`, `app.js`). No frameworks or build tools needed.
- `run.bat` — Quick compile and launch script for Windows.
- `out/` — Compiled `.class` files.

## The 7 traders

Every trader starts with the cash you choose and `20` shares of Herlads.

- **RationalTrader** — Buys when the price is below `125`, sells when it's above.
- **HerdTrader** — Copies yesterday's crowd (buys if more people bought than sold).
- **ContrarianTrader** — Does the opposite of yesterday's crowd.
- **LossAverseTrader** — Holds through dips and sells once the price hits `+5%` above its buy price.
- **OverConfidentTrader** — Buys more shares at once as its winning streak grows (up to 5), and sells if the price moves more than `5%` either way.
- **PanicTrader** — Sells whenever the price falls below its last sold price (initialized to the starting price `150`).
- **RandomTrader** — Picks `BUY`, `SELL`, or `HOLD` at random.

## Recent bug fixes

- Fixed `Market.marketResult()` passing `lastBuyers` instead of `stock.getPrice()` when calculating each trader's final net worth.
- Fixed `PanicTrader` leaving `soldPrice` at `0.0`, which prevented it from ever triggering a panic sell before its first sale.

## Server endpoints

If you want to hit the backend directly:

- `GET /api/health` — Returns `{"status":"ok"}`.
- `GET /api/simulate?tradersPerType=20&startingCash=5000&days=30&delayMs=60` — Streams `init`, `day`, `result`, and `done` Server-Sent Events.
