# Stage 8 — Settlement and evidence

Intent: a fixed-seed 365-day year must show oilseed pounds settling honestly and staying isolated from the bunch channel (`lat.md/validity-evidence#Baselines`, `lat.md/validity#Exploits, metamorphic, and counterfactual`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` and `... --driver scripted_farm_year --seed 1`, five attempts each. **Fixed seed:** 1. **Observed ledger delta:** none observable — every attempt aborted before dispatch with injected `EIO` on a CLI command module. No cash figure is claimed.

**Source symbols inspected:** direct sale cash writer (`market-channels.ts:957-960` calling `sellSpotLot`), `recordBuyerSale`/standing update (`:~980-1000`), `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`), `proxyLens` (`:1453-1456`), sunflower lens (`:1513-1520`), `FLOWER_SALES_LENSES` (`:1464-1521`).

- Code path: `sellSpotLot` posts cash and debits the oilseed lot; `getBuyerStanding(state, channelId)` scales the price; the direction `cash` debit and `other_income` credit are in the channel writer. The unit gate rejects an ornamental lot before any of this runs.
- Evidence is proxy-only: `proxyLens(marketLens('65-oilseed-sunflower-buyer-farmer', 'sunflower oil manufacturer quote (priced proxy)', 560, 300))` at `lifecycle-drivers-environmental.ts:1513-1520`, with `proxyLens` marking an advisory seam with a priced proxy (`:1453-1456`). `lat.md/flowers#Validation and evidence` confirms prompts 59–65 use flower proxy lenses.
- No committed artifact shows pounds settling at the catalog 25¢/lb reference, so the price conflict (F-01) is not caught by published evidence.

**Verdict:** `works` in code, `advisory-only` as evidence (F-04, High).

**Findings:** F-01, F-02, F-04.
