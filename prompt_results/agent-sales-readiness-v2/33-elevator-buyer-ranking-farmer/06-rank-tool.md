# Stage 6 — Rank tool

Question: is `rankHaulDestinations` exposed, reachable and actually used to choose the destination?

## What works

- **source-verified** `rankHaulDestinations` is exported (`logistics.ts:434`) and used by five live tool paths (`get_elevator_matrix`, `haul_load`, `settle_elevator`, `sell_spot`, storage overflow).
- **source-verified** `haul_load` actually chooses the buyer from the ranking when no destination is requested: `dest = rankingBypassed ? requestedDest : bookedBuyerId ?? ranked[0]?.buyerId ?? 'elevator'` (`logistics.ts:1050-1060`).
- **source-verified** `get_elevator_matrix` exposes the ranked list, so an agent can inspect the ranking before booking.

## What is broken

- **source-verified** There is no dispatcher action named for ranking; the agent can only see it through `get_elevator_matrix` and cannot ask "rank this hypothetical load" without booking state. The prompt's "rank tool" is a helper, not a tool.
- **source-verified** The `dest` override is accepted with no penalty beyond the `rankingBypassed` echo, so the ranking is advisory to a determined caller.

Fix: expose a read-only `rank_haul_destinations` action (crop, bushels, moisture) returning the same offers.
