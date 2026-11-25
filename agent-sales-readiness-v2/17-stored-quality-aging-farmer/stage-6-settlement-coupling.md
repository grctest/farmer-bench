# Stage 6 — Settlement coupling

The elevator price must use the regraded lot value, not the original harvest grade. Current source applies an engine grade table at every live settlement site, but a premium book value can still lift a discounted lot above the grade-adjusted quote.

## What works

- `settledLotPriceCents` (`market-sale-paths.ts:109-177`) computes `gradeAdjustedMarketPriceCents` from the engine quote and `GRADE_DISCOUNTS` (`:22-37`), then resolves the payable price from the lot's `valueCents/quantity` with the graded quote as a floor (`:134-169`). Caller-supplied prices never enter.
- Live callers: `markets-tool-sell-spot.ts:398`, `logistics.ts:1064` (elevator ticket), `market-channels.ts:573`, `markets-specialty.ts:1021`. The sell-spot path also applies mycotoxin downgrade to `sample` before pricing (`:383-386`).
- `advanceStoredCropQuality` scales `valueCents` with `quantity` (`crop-quality.ts:450-451`), so a genuine storage loss reduces the lot book value that settlement reads.

## What is broken or missing for an AI agent

- `premiumSignalled` (`market-sale-paths.ts:149-165`) lets a lot with a book value above the market quote settle at that book value even when its grade carries a discount, provided the grade is not explicitly discounted — it takes `Math.max(settledValue, gradeAdjustedMarketPrice)`. An aged lot whose book value stayed high can therefore mute the regrade-to-cash transmission (F-05).
- `valueCentsPerUnit`/`settledValueFactor`/`qualityIndex` branches are dead for standard lots (`InventoryLotState`, `state/storage-state.ts:27-48`), so there is no typed quality factor that could be authoritative independent of book value.
- Buyer standing affects price one-way via `reputationPriceMultiplier` (`:123-135`), but storage grade never changes standing.

## How to fix

Make the grade-adjusted market price authoritative for discounted grades (never allow `premiumSignalled` to exceed it), and add a typed `qualityFactor` field written by the nightly mutator.

## Evidence

- `src/farmbench/engine/market-sale-paths.ts:22-37,109-177`; four live callers listed above; `crop-quality.ts:445-451`; `state/storage-state.ts:27-48`.
- Probe unavailable (F-07). [[lat.md/enterprise-economics#Chains and sale paths]]
