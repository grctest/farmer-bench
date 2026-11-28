# Stage 6 — Rank tool

Design intent: `tools#Tool registry` requires the ranking to be exposed as a callable tool.

**Status: exposed through `get_elevator_matrix`, not under the helper name. (source-verified)**

`rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:435`) is a plain exported function, not an `OrderedToolDefinition`; no `name:'rankHaulDestinations'` exists. The agent-facing surface is the read-only `get_elevator_matrix` (`:757`), which calls it at `:798` and prints the ranked list and `rankedBuyerId`. `haul_load` also exposes `rankedDestinations`/`rankedBuyerId` in its result (`:1151,1169-1175`), and `sell_spot` echoes `rankedDestinations` under enforcement (`markets-tool-sell-spot.ts:809-815`).

**Finding (medium, source-verified):** an agent that calls `rankHaulDestinations` by name gets an unknown-tool rejection. Fix: register a thin read-only alias tool named `rankHaulDestinations` delegating to the matrix ranking, or rename the catalog entry so exposure is unambiguous.

Live chain: `get_elevator_matrix` (`:798`) / `haul_load` (`:950`) / `settle_elevator` (`:1444`) / `sell_spot` (`:247`) → `rankHaulDestinations` (`:435`) → `elevatorBuyerAlternatives` (`elevator.ts:585`).
