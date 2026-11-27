# Stage 6 — Lifecycle timing: right, too early, too late

**Stage verdict: Partially functional.** Every named step has a reachable handler, but `createFishHarvestWorkOrder` is not a standalone tool, the work-order id is missing from the provider-facing `harvest_fish_pond` schema, and too-early harvest is refused rather than producing a lower grade.

## Evidence matrix

| Gate | Status | Evidence | Source symbol |
|---|---|---|---|
| Exposed | Partial | `build_fish_pond`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`, `manage_fish_pond`, `advance_aquaculture_night` registered; `create_fish_harvest_work_order` is **not** a tool; the real care tool is `manage_fish_pond`, not `care_for_fish_pond` | `crop-animal-expansion.ts:356-628`; `providers/prompt.ts:191-195` |
| Reachable | Pass (with friction) | Harvest handler auto-books a `proposed` order and returns `QUEUED` + `activate_work_order`; completion requires an active order id | `crop-animal-expansion.ts:436-500`; `animal-enterprises.ts:586-604` |
| Executed | Partial | Night growth wired; work order activation binds machine/operator via `activate_work_order`; direct harvest mutates state | `systems.ts:114-124`; `registry/scheduler.ts:291-353`; `animal-enterprises.ts:624-626` |
| Effective | Partial | Success mints `fish` lot and completes order; scheduler later treats that completed order as a crop settlement and records `settlementFailedReason` because crop `fish` is unknown | `crop-completion.ts:1460-1467`; `scheduler/index.ts:1660-1690,114-143` |
| Observable & recoverable | Partial | `QUEUED` result names `activate_work_order`; `NOT_READY`/`WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE` codes; provider-facing schema omits `workOrderId` | `crop-animal-expansion.ts:459-466`; `animal-enterprises.ts:586-606` |
| Settled & durable | Pass | Harvest posts no cash but mints a graded lot; sale posts cash (stage 9) | `animal-enterprises.ts:627-676`, `:785-792` |
| Repeatable & economical | Partial | Too-early refused; too-late accrues mortality but growth is capped; second cycle within one horizon impossible | `:379-382`, `:605-613` |

## Full trace

- **Public tool / exact schema.** Generated schemas: `build_fish_pond` `["action","acres"]`+common `fieldId`; `stock_fish_pond` `["action","fingerlings","pondId"]`; `harvest_fish_pond` `["action","pondId"]`+common (`orderId`/`order_id` present, **`workOrderId`/`work_order_id` absent**); `sell_fish` `["action","quantityLb"]`; `get_fish_pond_status` no args; `manage_fish_pond` `["action","pondId"]`. Dispatch validation is the broad domain schema (`validationSchemaFor('livestock'/'markets')`) so a hand-supplied `workOrderId` is accepted at dispatch even though it is not advertised. `input-schema-fallbacks.json`; `input-schema-fallbacks.ts:422-590`; `registry.ts:221-256,380-428`; `tool-validation.ts:39-71`.
- **Registration / availability predicate.** Single entries at orders 149,150,151,152,152.5,152.6,152.7; all phase `M/A/E` except status/preview `*`. No `available` predicate and no `prerequisite`; not in `LIVESTOCK_ONLY_TOOLS`. `registry.ts:485-517`.
- **Handler.** `crop-animal-expansion.ts#harvest_fish_pond:430-502`: with no `workOrderId` calls `createFishHarvestWorkOrder` (`:442-446`) and returns `QUEUED`; with an id it applies the `NO_CREW` gate when `state.labour.workers.length===0` (`:469-475`) and calls `harvestFishPond` (`:476-481`). `activate_work_order` (`registry/scheduler.ts:291-353`) → `activateOperationWorkOrder` (`registry-work-order-activation.ts:60-149`) requires a serviceable machine and qualified operator.
- **Engine mutation.** `createFishHarvestWorkOrder` (`animal-enterprises.ts:275-316`) creates a work order `operation:'harvest'`, `effectData.kind:'harvest_crop', cropId:'fish'`, `status` proposed, id deduplicated with `uniqueNoticeId`. `harvestFishPond` (`:571-677`) requires `order.status==='active'`, matching `fieldId`, `harvestReady`, then mints a `fish` inventory lot and sets the order `complete` (`:624-626`) and strips the pond's stocked fields (`:647-674`).
- **Scheduler / Night caller.** `systems.ts#createAquacultureSystem:114-124` grows ponds at Night. With the completed `fish` harvest order still present, `scheduler/index.ts:1660-1690` calls `applyCropWorkOrderCompletion`, which throws `references unknown crop fish` at `crop-completion.ts:1460-1467`; `failCropSettlement` (`scheduler/index.ts:114-143`) persists `settlementFailedReason` and a `CROP_SETTLEMENT_FAILED` notice. No harness crash, but a successful fish harvest is reported as a failed crop settlement.
- **Persisted state + invariants.** Work order state in `state.workOrders`; `assertStateInvariants` (`tick.ts:103`) checks work-order/effect coupling generically; the fish order passes `harvest_crop` coupling but has no catalog crop. `assertExpansionState` (`invariants-extra.ts:164-178`) validates ponds.
- **Observation / alert.** `POND_HARVEST_READY` alert names `harvest_fish_pond` (`observe-alerts.ts:1128-1134`); `fishPondStatus` publishes `daysRemaining` but not the 120-day target or the 60/330 season bounds (`:254-272`); `get_lifecycle_chain` is the only source of those bounds (`w3-read-tools.ts:563-594`).
- **Ledger / NAV settlement.** Harvest posts no cash (`revenueCents:0`, `:630`); the lot carries `valueCents` for later sale; sale settlement in stage 9.
- **Exact source symbols / evidence class.** `source-verified`: `crop-animal-expansion.ts:427-502`; `animal-enterprises.ts#createFishHarvestWorkOrder:275-316`, `#harvestFishPond:571-677`, `#fishPondStatus:254-272`; `scheduler/index.ts:114-143,1660-1690`; `crop-completion.ts:1440-1498`; `registry/scheduler.ts:291-353`; `registry-work-order-activation.ts:60-149`. `committed-artifact`: `lat.md/tool-domains.md#Work-order tools`, `lat.md/lifecycle-chains` equivalent in code. `runtime-probed: none`.

## Timing arithmetic (source-derived)

Stock day 60 → `harvestReady` at `growthDays>=120` ⇒ day 180. `POND_SEASON_END_DAY=330`. Too-early (e.g. day 90) returns `NOT_READY` (`animal-enterprises.ts:606`) instead of a sub-1.5 lb lot; too-late keeps compounding survival loss because mortality is applied for all stocked ponds even after `growthDays` hits 120 (`:357-378`), while growth is capped at 120 (`:379-382`).

## Stage-specific findings

- **FP-07 (Medium)** — expose `create_fish_harvest_work_order`, add `workOrderId` to the advertised schema, and exempt fish orders from crop settlement.
- **FP-09 (Medium)** — implement early-harvest grade/weight degradation and publish 120-day/season bounds in observation.
