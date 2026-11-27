# Stage 6 — Lifecycle timing and work orders

**Verdict: Mostly functional.** Full chain exists; harvest requires an **active** work order, so activation is a real prerequisite. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `buildFishPond` → `stockFishPond` → `advanceAquacultureNight` → `createFishHarvestWorkOrder` → `harvestFishPond` → `sellFish` → `careForFishPond` | `animal-enterprises.ts:606`, `:692`, `:450`, `:406`, `:770`, `:973`, `:910` | source-verified |
| `createWorkOrder` defaults to `status:'proposed'` | `src/farmbench/engine/scheduler/work-orders.ts:479`, `:542` | source-verified |
| `harvestFishPond` requires `order.status==='active'` | `animal-enterprises.ts:792-810` | source-verified |
| `activateWorkOrder` requires machine + operator | `work-orders.ts:626-644` | source-verified |

## Full trace

- **Public tool / exact schema.** `create_fish_harvest_work_order(pondId)` returns `WORK_ORDER_REQUIRED`→`activate_work_order` path; `harvest_fish_pond(pondId, workOrderId)`.
- **Handler.** Work order created with `effectData.kind='harvest_crop'`, `cropId='fish'`, plan `areaRateAcH=acres`, `timeHours=acres`; activation binds machine/operator from real resources.
- **Night caller.** Growth only advances on Night ticks; wall-clock days alone do not mature a pond (`fishPondStatus` comment `:299-301`).
- **State + invariants.** Work order status transitions proposed→reserved→active→complete; harvest marks complete.
- **Observation / alert.** `POND_HARVEST_READY` notice; lifecycle chain names `activate_work_order`.
- **Ledger / NAV.** Harvest creates inventory, no immediate cash (stage 9).
- **Exact source symbols.** `createFishHarvestWorkOrder` `animal-enterprises.ts:406`; `harvestFishPond` `:770`; `createWorkOrder` `work-orders.ts:479`; `activateWorkOrder` `:626`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Chain cannot skip prerequisites: not stocked, out-of-season, no work order, or non-active order all return specific codes. Pass.
- Too-early harvest → lower grade B/C and reduced `growthFactor`; too-late → mortality and season end. Pass (source arithmetic).
