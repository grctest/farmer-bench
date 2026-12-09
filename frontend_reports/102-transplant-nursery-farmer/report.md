# The plug-and-transplant nursery farmer (plug as the product)

## Verdict
**Playable with manual fallback.** Guided Farm can prepare and follow up fields, but raising a plug batch, reading its readiness and planting it through a work order exist only as raw dispatcher tools in Manual, with no batch board or batch picker.

## Player loop
Build propagation capacity (greenhouse or protected structure), raise plug batches, manage climate and batch health, wait for the readiness window, plant the batch into a field through a planting work order that binds real resources, protect the establishing stand from weather, harvest and sell the crop (or the transplants), and immediately start the next batch so the nursery keeps supplying every field.

## Required actions
- Propagation capacity: `build_protected_structure`, `get_protected_structure_status`, `manage_greenhouse`.
- Batch lifecycle: `raise_transplants`, `plant_transplants`, `get_replant_advice`, `get_field_status`.
- Work orders: `start_work_order` (planting), `get_work_orders`, `activate_work_order`, `pause_work_order`, `resume_work_order`, `reorder_work_order`, `cancel_work_order`, `get_work_order_resume`, `get_action_capacity`.
- Field follow-up: `scout_field`, `irrigate_field`, `spray_field`, `harvest_field`, `sell_product`, `sell_spot`.
- Clock and reads: `get_observation`, `get_notices`, `end_phase`, `advance_one_day`.

## UX coverage
| Action | Guided Farm | Manual | AI | Gap |
|---|---|---|---|---|
| Build/read propagation capacity | No | Yes - protected-structure tools; structure ids are not in entity options | Generic run only | No greenhouse or structure card in Guided |
| Raise a plug batch | No | Yes, schema form; no batch list | No | No batch board, no cost/seed preview |
| Read batch health, ready day, expiry | No | Partial - only via alerts or read tools in the Inbox | No | No transplant alerts view on any surface |
| Plant the batch into a field | No | Yes - field picker exists, batch id must be typed | No | Batch id has no picker and is only visible in Inbox text |
| Planting work-order lifecycle | No - Guided only exposes tillage via `start_work_order` | Yes | No | Cannot pause/resume/reorder the planting order in Guided |
| Follow-up chores | Yes - irrigate, spray, scout, harvest, field status | Yes | Generic run only | None |
| Sell output | Partial - `sell_product`; raw crop lots are redirected to sale channels | Yes | Generic run only | Crop sale channels (`sell_spot`, `settle_elevator`) are Manual-only |
| Advance the clock | Yes | Yes | Yes | None |

## Critical gaps
- No transplant batch surface anywhere: batches are invisible until the player calls a read tool or an alert fires, and there is no ready/expiry countdown.
- No nursery or greenhouse representation in Guided: the farm board shows fields, herds and housings only, and the Guided catalog has no greenhouse or protected-structure action.
- `plant_transplants` needs a batch id that Manual cannot pick from a list; the only source is a prior Inbox entry.
- Guided hides work-order arbitration: an order created by tillage or planting cannot be paused, resumed, reordered or cancelled without switching to Manual.
- Session reproducibility is missing: no seed or opening-scenario field in either New Farm or Play, and no stance/observability control.
- The Shop dialog exists in Guided source but has no trigger, so buying nursery inputs or equipment from the shop flow is unreachable.
- The AI cockpit cannot be configured with this strategy or scenario; it can only launch a generic model season and stream logs.

## Recommended UX
- Add a **Nursery** card to Guided: one tile per batch with crop, cells, health, ready day, expiry and a Plant button that opens a field-target action prefilled with the batch id.
- Surface greenhouse/protected structures as buildings on the farm board and add `manage_greenhouse` plus `get_protected_structure_status` to the Guided catalog.
- Add a compact **Work orders** board (status, field, operation, capacity, pause/resume/reorder/cancel) instead of a plain entity list.
- Extend entity options with transplant batch, structure and work-order ids, and keep a recent-batch list in session state so ids survive Inbox trimming.
- Add seed/scenario/stance fields to session creation, and add a strategy prompt and scenario selector to the AI cockpit with a link to the run's live state.
- Repair the Shop trigger or remove the dead dialog so animal, equipment and input purchases are reachable from Guided.

## Priority
P2 - a specialist enterprise whose tools already exist; batch visibility and a work-order board are the main unlocks.

## Acceptance script
1. Start a Manual session; build a protected structure and confirm it appears in `get_protected_structure_status` output.
2. Raise a plug batch; confirm the batch id, cell count, cost and ready day in the Inbox.
3. Advance to readiness; confirm the readiness alert names the next enabling tool.
4. Plant the batch into a selected field; confirm a planting work order exists and that pausing/resuming it works in Manual.
5. Confirm the stand establishes from the batch (not direct seed) and harvest it.
6. Open Guided Farm and confirm no raise/plant-transplant action or batch tile exists; switch to Manual from the sidebar or an action dialog.
7. Sell the harvest through `sell_spot` (or `settle_elevator`) and confirm cash posts once.

## Core dependencies (out of scope)
- Opening-scenario selection is absent from `createRun`/`CreateSessionRequest`; the UI also omits the supported seed, stance and observability fields.
- F102-01 (High, still open): `transplantWeatherFactor` only scales a <=2.5% bonus and `TransplantBatchState` has no health field, so a frost-killed plug can still establish a full-value crop.
- Batch capacity, weather survival and the planting hand-off live in `src/farmbench/engine/transplants.ts` and `src/farmbench/tools/registry-work-order-planting.ts`; this report does not re-audit them.
