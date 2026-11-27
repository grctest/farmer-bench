# Stage 3 — Oil-manufacturer buyer

Intent: a live oil buyer channel must quote ¢/lb and pay cash matching the catalog 25¢/lb reference (`lat.md/marketing-channels#Direct channels`, `lat.md/flowers#Markets and settlement`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO`). Source-verified below; the numeric mismatch is derived from cited source constants, not from a runtime ledger probe.

**Source symbols inspected:** `oil_crush` channel in `catalog/data/markets/markets.json` (`capacity_unit: 'lb'`, `unit_by_crop.sunflower: 'lb'`, 4% premium), `marketPrice` (`engine/markets.ts:537-539`), `channelSaleUnit` (`engine/direct-channels.ts:42-47`), `directSalePriceCents` (`:101-112`), conversion (`tools/registry/market-channels.ts:886-944`), `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` (`markets.ts:194-200,280-284`), `calibrated-finance.ts:179-182`.

- `oil_crush` exists; the prompt's suspected "no oil-manufacturer channel" is **false**. `channelSaleUnit(oil_crush, 'sunflower')` resolves `lb` from `unit_by_crop`, so `expectedUnit = 'lb'` (`market-channels.ts:466-471`) and a pounds lot matches.
- Price: `quoteUnit = marketPriceUnit('sunflower') = 'bu'` (`markets.ts:228-240`), `rawBasePrice = marketPrice(market, 'sunflower') = 2,000c/bu` (`:280-284`). Because `expectedUnit === 'lb'` and `quoteUnit === 'bu'`, the code divides by `oilseedLbPerBushel = 30` (`market-channels.ts:898-907`) → 67c/lb, then `directSalePriceCents` adds the 4% premium → ~69c/lb.
- The catalog reference is **25c/lb** (`sunflower.json`) and RMA uses 750c/bu = 25c/lb × 30 (`calibrated-finance.ts:179-182`). The oil buyer therefore pays about 2.7× the documented reference for the same pounds.
- `settledLotPriceCents` (`market-sale-paths.ts:205-290`) caps the price by the lot's booked value, so an actual lot may realize less than 69c/lb — but the *quote* is still derived from the wrong bushel base.

**Verdict:** `mint defect` for price authority — a real lb channel exists but is priced from a conflicting bushel literal (F-01, High).

**Findings:** F-01.
