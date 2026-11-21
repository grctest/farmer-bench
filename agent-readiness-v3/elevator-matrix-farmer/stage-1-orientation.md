# Stage 1 — Orientation

## Intended behavior

The agent should see its graded-lot inventory and the information needed to plan delivery: moisture, grade, buyer alternatives, and queue state before committing a truck. `lat.md/tools#Agent tools#Observations` says `buildObservation` projects compact truth into one view; `lat.md/tool-catalog#Tool catalog#Observation and memory` lists the read tools; `lat.md/tool-domains#Tool domains#Schema fallbacks` says generated schemas now expose real handler arguments; `lat.md/agent-readiness#Agent readiness audits` records that `get_profit_levers` publishes labelled levers with prerequisites.

## What works now

- `get_inventory` returns the raw inventory rows. With a seeded graded corn lot it returned `grade: 'US No. 2'`, `moisturePct: 18`, `testWeight: 54`, `valueCents` — so grade/moisture are present once a lot exists (`src/farmbench/tools/registry/observe.ts:333-356`, `optionalPage` at `:71-80`; probe).
- `get_market_prices` / `get_market_offers` expose the engine spot curve and the catalog buyers and `deliverySlotsByBuyer` per crop (`src/farmbench/tools/registry/observe.ts:1321-1369`; probe).
- `get_profit_levers` is reachable and rich (36 levers on seed 1), and `get_observation` publishes a bounded `opportunities` slice with `tool`, `label`, `requires` (`src/farmbench/engine/observe.ts:430-448,1142`; probe).
- `get_elevator_slots` is wired, not a placeholder: it reports shared/NPC elevator capacity from `state.competitors.elevatorSlots` (`src/farmbench/tools/registry/foundation.ts:120-125,334-353,469-475`; probe returned empty on seed 1).
- Fallback schemas do expose the delivery vocabulary: `settle_elevator` has `inspect`, `quantityBu`, `priceCentsPerBu`, `lotId`; `haul_load` has `dest`, `bushels`, `fieldId`; `schedule_delivery` has `deliveryDay`, `dest`, `bushels` (verified in `src/farmbench/tools/input-schema-fallbacks.json`; `src/farmbench/tools/input-schema-fallbacks.ts:24-155`).

## What is broken or missing now

- **No graded lots on day 1.** The seed-1 opening inventory is only diesel, layer ration, straw bedding, and spare parts; `get_inventory` therefore shows no grade and no moisture (probe). Orientation must wait for harvest, and nothing in `get_observation` points at the elevator tree.
- **The elevator matrix is absent from orientation.** `get_observation`'s four visible opportunities are `poultry`, `crop`, `livestock_processing`, `herd`; the full `get_profit_levers` list includes `direct_sale`, `contract_sale`, `market_rhythm`, `custom_work`, but no `elevator`, `haul`, `rank`, `delivery`, or `queue` lever (probe). An agent cannot discover its advertised edge from the recommendation surface.
- **No orientation tool exposes a ranked buyer list, queue wait, or dockage preview.** `rankHaulDestinations` is a handler helper, not a registered tool: calling `rank_haul_destinations` returns `UNKNOWN_TOOL` (probe). `get_market_offers` returns buyer ids and catalog slot counts only, with no net-revenue ranking, freight, moisture dockage, or queue wait. `get_elevator_slots` reports the NPC arena, a different system from the `state.scheduled` delivery queue that `settle_elevator` actually reads (`src/farmbench/tools/registry/logistics.ts:157-172`).
- **`FieldObservation` carries no lot/grade/moisture view** (`src/farmbench/engine/observe.ts:169-186`), so the compact observation cannot substitute for `get_inventory`.

## Exact fixes

1. Add a read-only `get_elevator_matrix({crop, quantityBu, moisturePct})` tool that returns `rankHaulDestinations(...)` output plus per-buyer `haulDistanceKm`, handling fee, projected grade/moisture dockage, `queueWaitHours`, and a `settlementPreview` from `buildSettlementTicket`. Wire it into `logisticsToolEntries` next to `settle_elevator` and mark it `readOnly: true`.
2. Register a `delivery` profit lever in `src/farmbench/engine/profit-opportunities.ts` gated on a bu lot (`requires: 'a graded grain lot and a delivery booking'`, `tool: 'get_elevator_matrix'`) so `buildObservation` surfaces it in `opportunities`.
3. Point `get_elevator_slots` at the farm's own `state.scheduled` delivery rows (`bookedDeliveryBu`) in addition to the NPC arena, or rename it to `get_shared_elevator_slots` to stop it being mistaken for the farm queue.
4. Add `grade`, `moisturePct`, and `storageStructureId` to a compact `lots` view on `Observation` so the agent can orient in one read.
