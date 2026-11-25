# Stage 1 — Orientation

Before committing a lot, the agent needs to see its grade, the buyer's bid and the discount schedule. The current observation layer now publishes exactly that: saleable lots carry grade, the canonical haircut rate, a reputation-adjusted net quote and a `sell_spot` enabler. This closes v1 F-02; the remaining orientation gap is that `get_market_offers` still shows a raw quote with no haircut.

## What works

- `SaleableLotObservation` rows are built at `src/farmbench/engine/observe-views.ts:325-375`: `readGrainLotQuality(lot)` supplies grade/moisture/test weight, `canonicalGradeDiscountRate(quality.grade)` (`:330-332`) supplies the published haircut, and `netQuoteCentsPerUnit` (`:333-339`) applies `1 − rate` and the buyer-standing multiplier.
- Each row exposes `grade`, `gradeDiscountRate`, `buyerStandingMultiplier`, `netQuoteCentsPerUnit`, `moisturePct`, `phiViolated`, `mycotoxinRiskIndex` and `enablingTool: 'sell_spot'` (`:341-374`). [[lat.md/tool-catalog#Observation and memory]]
- `GRADE_DISCOUNTS` itself is the single authority (`src/farmbench/engine/market-sale-paths.ts:22-37`) and is re-exported as `CANONICAL_GRADE_DISCOUNTS` (`src/farmbench/engine/elevator.ts:282-283`), so the observed rate matches settlement.

## What is broken or missing for an AI agent

- **F-06 — `get_market_offers` shows the raw quote.** `src/farmbench/tools/registry/observe.ts:1324-1360` returns `spotPriceCents = marketPrice(...)` with no grade or reputation adjustment, so an agent that prices from that tool overstates what `sell_spot` will pay for a graded lot.
- **F-05 — no tool publishes the discount schedule.** `GRADE_DISCOUNTS` is reachable in code and observation rates, but there is no `get_grade_schedule` read tool; an agent must infer band values from the observed rate on lots it happens to hold.
- **F-05 — dead buyer-ranking helpers.** `selectElevatorBuyer` is re-exported only from `src/farmbench/public/engine-markets.ts:40` and `gradeDiscountTableCents` (`src/farmbench/engine/elevator.ts:287-293`) has no production caller, so the documented alternative-buyer view is not tool-reachable.

## How to fix

- Add `grade`, `gradeDiscountRate` and a reputation-adjusted payable quote to `get_market_offers`, or document that `saleableLots` is the authoritative sale view.
- Add a `get_grade_schedule` read tool projecting `GRADE_DISCOUNTS`; wire `selectElevatorBuyer` into the `get_elevator_matrix` data path.

## Evidence

Source-verified: `observe-views.ts:325-375`; `market-sale-paths.ts:22-37`; `elevator.ts:282-293`; `observe.ts:1324-1360`; `public/engine-markets.ts:40`. Runtime probe unavailable (EIO), see folder README.
