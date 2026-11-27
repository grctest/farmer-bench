# Stage 6 — Rank tool

**Status: exposed through `get_elevator_matrix`, not under the helper name.**

`rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:435-527`) is a plain exported function, not an `OrderedToolDefinition`; a tool search finds no `name:'rankHaulDestinations'`. The agent-facing surface is the read-only `get_elevator_matrix` (`:754-888`), which calls it at `:798` and prints the ranked list and `rankedBuyerId` (`:846,865-883`). `haul_load` also exposes `rankedDestinations` and `rankedBuyerId` in its result (`:1151,1169-1175`), and `sell_spot` echoes `rankedDestinations` when delivery enforcement is on (`markets-tool-sell-spot.ts:809-815`).

**Finding (medium, source-verified):** the prompt asks whether `rankHaulDestinations` itself is exposed and used by a dispatcher action. It is not directly callable; an agent that tries `rankHaulDestinations` will get an unknown-tool rejection. Fix: either register a thin read-only alias tool named `rankHaulDestinations` delegating to `get_elevator_matrix`'s ranking, or rename `get_elevator_matrix` in the tool catalog/docs so the exposure is unambiguous.

Live-caller chain: `get_elevator_matrix` (`:798`) / `haul_load` (`:950`) / `settle_elevator` (`:1444`) / `sell_spot` (`:247`) → `rankHaulDestinations` (`:435`) → `elevatorBuyerAlternatives` (`elevator.ts:585`). Source-verified, not runtime-probed.
