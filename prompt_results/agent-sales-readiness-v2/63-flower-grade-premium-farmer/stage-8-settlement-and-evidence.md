# Stage 8 — Settlement and evidence

Intent: a fixed-seed 365-day year must show the grade premium and standing effect in cash/receivable/NAV/standing (`lat.md/validity-evidence#Baselines`, `lat.md/validity#Exploits, metamorphic, and counterfactual`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1` and `... --driver scripted_farm_year --seed 1`, five attempts each. **Fixed seed:** 1. **Observed ledger delta:** none observable — every attempt aborted before dispatch with injected `EIO` on a CLI command module. No cash/standing number is claimed.

**Source symbols inspected:** `settledLotPriceCents` callers that post cash (`markets-tool-sell-spot.ts:522`, `market-channels.ts:933`, `markets-specialty.ts:1299`), `qualityAdjustedPriceCents` (`:158-166`), `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`), `proxyLens` (`:1453-1456`), florist lens (`:1497-1504`).

- In code the grade haircut reaches cash: `settledLotPriceCents` output is passed to `sellSpotLot`/`sell_direct` writers which post cash and standing deltas; a `florist_c` bunch pays 78% of the graded quote (runtime-verified rate 0.22) before standing adjustment.
- Evidence is proxy-only: `proxyLens(marketLens('63-flower-grade-premium-farmer', 'florist grade premium (priced proxy)', 610, 300))` at `lifecycle-drivers-environmental.ts:1497-1504`, with `proxyLens` explicitly marking advisory seam and priced proxy (`:1453-1456`). `lat.md/flowers#Validation and evidence` confirms the flower lenses are proxies for prompts 59–65.

**Verdict:** `works` in engine code, `advisory-only` as published evidence (F-04, High).

**Findings:** F-04.
