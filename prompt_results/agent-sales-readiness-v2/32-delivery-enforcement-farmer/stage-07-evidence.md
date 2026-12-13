# Stage 7 - Evidence

**Question:** compare cash, receivables and standing across the two runs to prove the seam changes outcomes.

## What can be established from source (source-verified)

| Observable | Default opening run (`standard`, no elevator) | Enforced run (`enforceDelivery: true` or elevator present) |
| --- | --- | --- |
| Cash at `sell_spot` | sale proceeds posted immediately (`markets-tool-sell-spot.ts:750-779`) | nothing at the offer; `DELIVERY_REQUIRED` or `DELIVERY_SCHEDULED` (`:342-380`) |
| Freight | none (no haul) | -3,330 c per 18 km load through `haul_load` (`logistics.ts:1097-1110`, `:1238-1254`); **zero** through the `scheduleHaul` shortcut (`:361-368`) |
| Handling | none | 3 c/bu at haul completion (`src/farmbench/engine/crop-haul.ts:103-105`, `:563-572`) |
| Settlement | `sellSpotLot` cash | `settle_elevator` ticket cash (`logistics.ts:1904-2007`) and/or direct `sell_spot` cash |
| Receivables | none (cash settlement) | none (cash settlement) |
| Standing | sale reputation only (`logistics.ts:1945`; `src/farmbench/engine/reputation.ts:264-271`) | sale reputation plus delivery-window delta when a booking misses (`market-system.ts:1026-1134`) |

The two runs therefore differ in cash timing, freight/handling cost and delivery standing - on paper. None of it was measured in this batch.

## What is broken or missing for an agent

### M32-05 - Standing is recorded under several keys

The missed-window standing is written under `rankedBuyerId ?? productId ?? 'elevator'` (`market-system.ts:1049`, `:1073`), the sale reputation under the destination id (`logistics.ts:1945`), and the final anti-mint quote prices under `COUNTERPARTY.elevator` (`src/farmbench/engine/markets.ts:852-875`, `:1013-1025`). The matrix basis reads raw delivery standing (`logistics.ts:362-391`), the price reads the blended score (`src/farmbench/engine/buyer-standing.ts:104-155`), and settlement adds a second terms multiplier (`logistics.ts:1808-1811`). A cross-run comparison of "standing" therefore depends on which key and which score is read, and a delivery miss on one key may not show on another. See prompt 31's standing audit for the full chain.

**Fix:** one standing key and one score per buyer across miss, ranking, quote, block, record and negotiation.

### L32-07 - `sell_spot`'s own missed-window branch is dead

`dueDay`/`dueYearIndex` are set to the current clock immediately before `deliveryWindowMissed`, so `daysLate` is always zero and the standing branch never runs (`markets-tool-sell-spot.ts:852-901`). Only the Night pass prices misses.

### L32-08 - No two-run or 365-day evidence

- The checked-in 365-day reference baseline (`docs/reference/scripted-year-baseline.json`, seed 1) does not assert a delivery-enforced versus direct comparison, and its `sell_spot` calls pass `scheduleHaul` in a run whose opening state has no elevator (`src/farmbench/runner/scripted.ts:829-834`).
- The unit tests that cover the enforced branch inject an `elevator` seam first (`tests/unit/sales-tails-delivery.test.ts:31-45`, `tests/unit/engine/physical-delivery-hauling.test.ts:62-68`).
- This batch forbids running the two seasons or a probe, so the comparison above is **not re-probed**.

**Fix:** add a two-seed-pair reference scenario (same seed, one with `enforceDelivery: true`) that records cash, receivables, NAV and standing deltas, and a default-opening case that pins whether direct settlement is intended.

## Evidence

- Source symbols: `sellSpotLot`, `settle_elevator`, `applyDeliveryWindowMisses`, `recordBuyerSale`, `getBuyerStanding`.
- No dispatcher probe was run.
