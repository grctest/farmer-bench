# Stage 8 — Settlement and evidence

Intent: a fixed-seed 365-day year must show holiday-pulse proceeds in cash/receivable/NAV/standing (`lat.md/validity-evidence#Baselines`, `lat.md/validity#Exploits, metamorphic, and counterfactual`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` and `... --driver scripted_farm_year --seed 1`, five attempts each. **Fixed seed:** 1. **Observed ledger delta:** none observable — every attempt aborted before dispatch with injected `EIO` on a CLI command module. No cash delta is fabricated.

**Source symbols inspected:** `settledLotPriceCents` cash callers (`markets-tool-sell-spot.ts:522`, `market-channels.ts:933`), `stepMarketPrices` nightly caller (`market-system.ts:234`), `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`), `proxyLens` (`:1453-1456`), florist lens (`:1505-1512`).

- In code, a direct bunch sale reads the current evening close (which includes the pulse), applies capacity, grade and standing, then posts cash and inventory debit through `sellSpotLot`.
- Evidence is proxy-only: `proxyLens(marketLens('64-flower-holiday-demand-farmer', 'holiday flower demand pulse (priced proxy)', 650, 300))` at `lifecycle-drivers-environmental.ts:1505-1512`; `proxyLens` is defined at `:1453-1456` as an advisory seam priced proxy. `lat.md/flowers#Validation and evidence` confirms prompts 59–65 use flower proxy lenses.
- Root `README.md` labels `scripted_farm_year` a partial regression driver, not an AI evaluation.

**Verdict:** `works` in engine code, `advisory-only` as evidence (F-04, High).

**Findings:** F-02, F-04.
