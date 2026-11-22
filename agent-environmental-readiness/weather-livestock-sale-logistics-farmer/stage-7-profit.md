# Stage 7 — Profit

Does a fixed-seed 365-day year reward timing sales around weather and punish missed pickups through discounts, or is it cosmetic? **Neither.** No published fixed seed is profitable, no shipped driver exercises `send_to_processing`, and no calibration band or counterfactual ties a sale-logistics strategy to NAV. A perfect pickup-timing agent cannot be shown to beat a naive one. [[lat.md/validity-evidence#Validity evidence#Baselines]] [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]

## What works

- Sales do reach NAV: `sellLivestockProduct` posts cash and `livestock_sales` (`registry-livestock-sales.ts:643-685`) and `settleDueProcessing` books collected cash (`market-system.ts:672-695`); `scoreFarmRun` computes the dual-basis NAV from those postings (`src/farmbench/engine/scoring.ts#scoreFarmRun`; [[lat.md/scoring#NAV and outcomes]]). So the ledger plumbing that profit is computed from is live.
- The processor standing and notices are persisted in observation, providing at least bookkeeping of missed pickups.

## What is broken or missing for an AI agent

- **Every fixed seed loses money.** `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profitCents −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot. `README.md:3-7,48` and [[lat.md/validity-evidence#Validity evidence#Baselines]] state fixed costs/yields still need calibration and `scripts/check-reference-year.ts` does not enforce a profitability floor.
- **No driver exercises the loop.** `src/farmbench/runner/scripted.ts:586-616` sells crops via `sell_spot` and eggs via `sell_product` only; it never calls `send_to_processing`. `LifecycleDriverId` (`runner/lifecycle-drivers.ts:33-48`) has no livestock-processing or weather-sale-logistics driver, and `DRIVER_BANDS` (`runner/lifecycle-drivers.ts:197`) publishes no score band for it.
- **No calibration/counterfactual evidence.** `src/farmbench/validity/calibration.ts` bands and `counterfactual.ts` do not cover processor-pickup discounts; there is no asserted "timed-sales beats naive-sales" relation and no metamorphic/counterfactual id for it ([[lat.md/validity#Publication gates]]).
- **The persona's tool cannot move the mechanic anyway.** Since [stage 5] `sellLivestockProduct` bypasses pickups, the section-4 strategy has no path to a weather discount or delay at all — so even a calibrated discount would not affect an agent following the documented tool.

## How to fix

- After F-01–F-06, add a `sale_logistics`/`livestock_processing_year` lifecycle driver that uses `send_to_processing`, times pickups against `get_weather_forecast`, and publishes a `DRIVER_BANDS` band.
- Add a seeded counterfactual asserting that a weather-timed sale arm has higher NAV / fewer discounts than a naive `today+14` arm on seed 1, and register a calibration band for the weather-discount function.
- Rebalance fixed costs/yields and enforce a published profitability floor so the whole benchmark — and this strategy in particular — can clear a positive score on fixed seeds.
- Recompute `docs/reference/scripted-year-baseline.json` once the loop and economics land, and document the profit delta attributable to sale-logistics timing.

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json`; `README.md:3-7,48`; `scripted.ts:586-616`; `lifecycle-drivers.ts:33-48`; `registry-livestock-sales.ts:643-685`; `market-system.ts:672-695`. Runtime probe unavailable (environment EIO), see folder README.
