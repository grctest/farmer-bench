# Stage 3 — Growing and perennial value

Both `growingCropValueCents` and `perennialStandValueCents` enter the live NAV fold, so they are real book buckets. They are not realized by a sale: a standing crop becomes cash only after harvest and a separate `sell_spot`/`settle_elevator` call, and no helper connects the bucket estimate to the eventual proceeds.

## What works

- `growingCropValueCents` (`src/farmbench/engine/crop-valuation.ts:42-62`) values a non-failed stand from `biologicalYieldPerAcre` (or potential × quality × progress), acres and net price after harvest cost. [[lat.md/crops#Crops and soil#Yield and harvest]]
- `perennialStandValueCents` (`:65-101`) values a perennial stand over remaining stand life with expected cuts, quality and establishment cost; both are called in `collectRawSums` (`scoring.ts:855,861`).
- Harvest settlement produces graded lots with `valueCentsPerUnit` and a `harvestReport` (`crop-completion.ts:1129-1166`), which `sell_spot` can convert to cash through `settledLotPriceCents` (`markets-tool-sell-spot.ts:398-496`). [[lat.md/events-markets#Markets and prices]]
- Perennial blocks can be harvested into a saleable fruit lot (`perennial-blocks.ts`), so a realization path exists in principle.

## What is broken or missing for an AI agent

- The growing bucket applies an internal 0.85 haircut (`crop-valuation.ts:56-61`) that `FORCED_LIQUIDATION_HAIRCUTS.growing` applies again (`scoring.ts:569`), so the book value an agent sees is already discounted while the published table implies only one discount. (F-04)
- No caller bridges `growingCropValueCents` to the eventual `sellSpotLot` revenue; the agent cannot verify that building a standing crop added the amount NAV claims. (F-03)
- Perennial value uses `expectedCutsPerYear` and stand life regardless of the 365-day horizon; no helper marks the portion unrealizable within one season. [[lat.md/agent-readiness#Agent readiness audits#Post-v2 remediation pass (current implemented state)]]

## How to fix

1. Make the growing bucket an unhaircut biological estimate and apply only the published forced haircut.
2. Add a realization receipt for harvest→sale that reports the growing-bucket release, lot book value and cash delta.
3. Mark the beyond-horizon perennial portion with an explicit unrealizable flag or haircut.

## Evidence

`crop-valuation.ts:18,42-101`; `scoring.ts:569,855,861`; `crop-completion.ts:1129-1166`; `markets-tool-sell-spot.ts:398-496`; `engine/markets.ts:567-750`. Probe unavailable (EIO).
