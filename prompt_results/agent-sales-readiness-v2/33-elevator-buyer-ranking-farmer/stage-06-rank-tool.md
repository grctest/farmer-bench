# Stage 6 - Rank tool

**Question:** is `rankHaulDestinations` exposed, reachable and actually used to choose the destination?

**Answer:** reachable and used, but only indirectly - there is no standalone rank tool; it is a helper inside five registered tools.

## What works (source-verified)

- `rankHaulDestinations` is an exported helper (`src/farmbench/tools/registry/logistics.ts:443-537`), not its own tool entry.
- It is called by `get_elevator_matrix` (`:842`) for the readout, by `haul_load` (`:1044`) for its destination fallback and data, by `settle_elevator` (`:1567`) for premium/basis, by `sell_spot` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:311`) and by storage overflow (`src/farmbench/tools/registry/storage.ts:1969`).
- It actually chooses the buyer where the choice is open: `sell_spot` sets `deliveryDest = ranked[0]?.buyerId ?? ...` before booking (`markets-tool-sell-spot.ts:321-324`), and `get_elevator_matrix` defaults `chosen = requestedOffer ?? ranked[0]` (`logistics.ts:865-867`).
- It is phase-`*` reachable through `get_elevator_matrix` and phase `M/A/E` through the others.

## What is broken or missing for an agent

- **On `haul_load` the booking decides first.** `dest = rankingBypassed ? requestedDest : (bookedBuyerId ?? ranked[0]?.buyerId ?? 'elevator')` (`logistics.ts:1075-1077`), and a same-day booking is mandatory (`:1078-1096`). Since `schedule_delivery` does not rank, the ranked list usually only describes, it does not select.
- **Explicit `dest` bypasses ranking** (`:1041-1043`, `:1075-1077`) with only a `rankingBypassed` flag in the result.
- **The ranking is ungraded.** It prices the raw market quote (`:460-462`) and never the lot grade, so a `sample` lot is ranked as sound; settlement then prices the grade (and can refuse reconciliation, see prompt 30).
- **No dedicated tool.** An agent cannot call "rank" on its own; it must know to call `get_elevator_matrix` or pass the right arguments to a sale tool.

**Fix:** expose the ranking as an explicit read (or as the default destination choice in `schedule_delivery`), pass the lot grade into it, and include the chosen offer's id in every sale result.

## Evidence

- Source symbols: `rankHaulDestinations`, `elevatorBuyerAlternatives`.
- Live-caller chain: `sell_spot` (`markets-tool-sell-spot.ts:311`) -> `rankHaulDestinations` -> `deliveryDest` (`:321-324`) -> `scheduleHaulBooking` (`:361`).
- No dispatcher probe was run.
