# Stage 8 — Settlement and evidence

The final test is whether oilseed pounds land in cash matching the 25¢/lb catalog reference and never leak into a bunch channel. The ¢/lb cash is reachable via the book-value cap; no oilseed-specific counterfactual is attested.

## What works

- `sellSpotLot` posts a balanced ledger and debits the lot (`markets.ts:663` onward); `sell_direct` posts a premium and labour (`market-channels.ts:760-828`). The payable price from `settledLotPriceCents` is the lower of the ≈25¢/lb booked value and the graded bushel quote (`market-sale-paths.ts:184-198`), so a normal sunflower lot pays close to 25¢/lb.
- `RMA_CROP_PROFILES.sunflower` (`calibrated-finance.ts:174-191`) corroborates the 30 lb/bu basis and 750¢/bu equivalent; `oilseedLbPerBushel` (`crop-quality.ts:1589-1598`) is catalog-backed.
- `scoreFarmRun`/`buildObservation.finance.navCents` (`observe.ts:2458-2468`) fold the cash and remaining inventory into NAV.
- The committed artifact verifies seeded 365-day runs with 113 counterfactuals and profitable-seed floors (`docs/reference/scripted-year-baseline.json`, `lat.md/validity-evidence.md:13-19`).

## What is broken or missing for an AI agent

- No `lensCounterfactuals` id contains `oilseed` or `sunflower`; there is no runtime proof that the ¢/lb price holds or that a bunch attempt is rejected.
- The ¢/lb result is incidental to the `min(book, quote)` cap rather than a quoted oil price; a higher booked value or a unit change would produce a bushel-denominated price on a pound lot (F-02).
- No unit-mismatch counterfactual can be run because no `sunflower_flowers` product exists (F-03).
- Artifact figures (−20,105,289 / −26,548,381 / −13,077,812¢, all unprofitable) disagree with root `README.md:3` (−2,103,118 / −2,968,792 / +431,722¢) — prose drift (F-09).

## How to fix

1. Add a `65-oilseed-sunflower-buyer-farmer` lens to `COUNTERFACTUAL_LENSES` (`lifecycle-drivers-environmental.ts:1454`) with an arm asserting payable ≈25¢/lb from a catalog-sourced lot and a second arm asserting `UNIT_MISMATCH` on a flower-channel attempt.
2. Add the oil buyer channel and unit guard (F-01/F-03) so both arms have real routes.
3. Regenerate `README.md:3` and `lat.md/validity-evidence.md:11` from the artifact.

## Evidence

- `src/farmbench/engine/market-sale-paths.ts:184-198`; `engine/markets.ts:663`; `tools/registry/market-channels.ts:760-828`; `engine/calibrated-finance.ts:174-191`; `engine/observe.ts:2458-2468`; `docs/reference/scripted-year-baseline.json`; `README.md:3`; `lat.md/validity-evidence.md:7-19`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1` (and `--seed 3`). Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); artifact figures quoted from committed JSON only. [[lat.md/validity-evidence#Baselines]]
