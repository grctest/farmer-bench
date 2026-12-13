# Stage 2 - Alternatives

**Question:** does `elevatorBuyerAlternatives` have a live caller and rank on net revenue, not headline price?

**Answer:** yes. The suspected "pure helper never called by the sale tool" is not confirmed.

## What works (source-verified)

- `elevatorBuyerAlternatives` (`src/farmbench/engine/elevator.ts:619-700`) computes per buyer: disposition from moisture, gross revenue, basis and premium (both `quantity × cents/bu`), drying fee, transport cost (`distance × cents/km`), queue wait and idle cost, accepted/deferred bushels, and `netRevenueCents = max(0, gross + basis + premium − drying − transport − queueIdle)` (`:656-692`).
- It sorts by `netRevenueCents` descending, then queue wait ascending, then buyer id (`:694-699`) - net revenue, not headline price. The headline price is the same market price for every buyer in a ranking call (`src/farmbench/tools/registry/logistics.ts:460-462`, `:501`), so the ordering is driven by premium/basis/drying/transport/queue.
- Live caller: `rankHaulDestinations` (`logistics.ts:531`), itself called by `get_elevator_matrix` (`:842`), `haul_load` (`:1044`), `settle_elevator` (`:1567`), `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:311`) and storage overflow (`src/farmbench/tools/registry/storage.ts:1969`).
- The moisture discount is deliberately **not** deducted from `netRevenueCents` (`elevator.ts:546-550`, `:665-667`) because settlement does not charge it.

## What is broken or missing for an agent

### N33-05 - `selectElevatorBuyer` has no caller

`selectElevatorBuyer` (`elevator.ts:702-717`) is a published wrapper around `elevatorBuyerAlternatives[0]` with no caller in `src/` outside its definition (single-pass reference scan; a test imports it for a type assertion at `tests/unit/engine/physical-delivery-hauling.test.ts:133-165`, which is not a settlement caller).

**Why it matters:** it advertises a "select" authority that nothing uses; the actual selection is inline in each caller (`logistics.ts:865-867`, `:1075-1077`; `markets-tool-sell-spot.ts:321-324`).

**Fix:** delete it or make the callers use it, so one function owns "pick the best buyer".

## Evidence

- Source symbols: `elevatorBuyerAlternatives`, `selectElevatorBuyer`, `rankHaulDestinations`.
- Live-caller chain: `sell_spot` (`markets-tool-sell-spot.ts:311`) -> `rankHaulDestinations` (`logistics.ts:531`) -> `elevatorBuyerAlternatives`.
- No dispatcher probe was run.
