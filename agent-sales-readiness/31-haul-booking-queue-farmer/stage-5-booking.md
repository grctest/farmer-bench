# Stage 5 — Booking

`schedule_delivery` and `haul_load` are real mutators, not notices. Booking writes a `kind:'delivery'` item into `state.scheduled`; `haul_load` consumes the covering booking, charges freight to cash and creates a binding `haul_grain` work order that settles into an elevator lot. The agent-visible gap is that the work order may still need `activate_work_order` and the shipped 365-day driver never calls this chain at all. [[lat.md/tool-domains#Work-order tools]] [[lat.md/marketing-channels#Elevator and freight]]

## What works

- `schedule_delivery` (`src/farmbench/tools/registry/logistics.ts:479-553`) caps, then appends `{id, dueDay, dueYearIndex, kind:'delivery', productId:dest, quantity, unit:'bu'}` to `state.scheduled` (`:536-551`) and returns the item with `code:'OK'`. `scheduleHaulBooking` does the same plus a `haul` work order (`:201-272`).
- `haul_load` (`logistics.ts:280-475`) validates field/lot/bushels, requires a same-day booking (`:345-363`), computes freight (`freightCostCents`, `:364-366`), checks cash (`:367-373`), **consumes** the scheduled booking (`:381-402`), then calls `createOperationWorkOrder` with `effectData {kind:'haul_grain', lotId, bushels, dest}` (`:403-414`). The freight is posted `debit marketing / credit cash` and `finance.cashCents` is recomputed from the ledger (`:421-447`) — a real cash mutation.
- Work-order binding is genuine: `createOperationWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:172`) resolves field/implement/operator and returns a work-order id; `haul_load` surfaces `enablingTool:'activate_work_order'` (`:453-454`) so a queued/bound order is visible to the agent. [[lat.md/tool-domains#Work-order tools]]
- The work order settles into cash and storage: `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts:16-78`) posts a 3¢/bu handling fee (`storage`/`cash`) and creates a new lot with `storageStructureId = ELEVATOR_RECEIVING_STRUCTURE_ID = 'elevator'` (`:65-76`; `src/farmbench/engine/state/invariants.ts:368`), which is exactly what `settle_elevator` requires (`logistics.ts:585-595`). Seller reputation is recorded on settlement via `recordSaleReputation` (`:894-898`).
- `logisticsToolEntries` (`logistics.ts:276`) is registered in the canonical registry (`src/farmbench/tools/registry.ts:141`), phase `M/A/E`, so all tools are exposed through the public dispatcher.

## What is broken or missing for an AI agent

- **The chain is opt-in in a shipped season.** `scripted_farm_year` calls `sell_spot` with `scheduleHaul:true` only (`src/farmbench/runner/scripted.ts:604-609`); that flag is read only when `deliveryEnforcementEnabled(state)` is true (`src/farmbench/tools/registry/markets.ts:223-224`), which is **false** on a default `standard` seed-1 run (`state.elevator` absent, `configId:'standard'`; `src/farmbench/engine/market-system.ts:54-81`). No shipped driver calls `haul_load` or `settle_elevator`, so the profitable reference year never books, hauls or pays freight (F-01).
- `haul_load` binds a work order but does not activate it; the agent must make a second `activate_work_order` call or wait for the scheduler. The returned `enablingTool` is advisory data, not an automatic transition.
- Destination-id mismatch can make an otherwise valid booking unusable for a ranked haul (Stage 3, F-02).
- No enabling opportunity or observation surfaces the chain before the agent discovers it (Stage 1).

## How to fix

- Add a delivery-enabled reference driver/scenario (e.g. `--driver hauled_year` with `state.elevator`/`configId:'...delivery...'`) that calls `schedule_delivery → haul_load → activate_work_order → settle_elevator`, and publish its score band alongside `docs/reference/scripted-year-baseline.json`.
- Either auto-activate the `haul_grain` work order inside `haul_load` when resources are free, or return a single combined tool that books, hauls and activates so the agent is not forced to infer the second call.
- Canonicalize destination ids (F-02) and surface an enabling opportunity (Stage 1).

## Evidence

- Source: `logistics.ts:201-272,280-475,479-553`; `registry-work-orders.ts:172`; `crop-haul.ts:16-78`; `state/invariants.ts:368`; `registry.ts:141`; `scripted.ts:604-609`; `markets.ts:223-224`; `market-system.ts:54-81`.
- Fixed-seed probe (`--seed 1`, this run): `schedule_delivery {deliveryDay:1,bushels:5000}` → `OK`; `haul_load {lotId:'L-YARD',bushels:5000,dest:'elevator'}` → `OK`, `freightCents:19980`, `workOrderId` returned with `enablingTool:'activate_work_order'`; `settle_elevator {lotId:'L-ELEV'}` → `OK`, `revenueCents:460000`. Probe ran successfully (EIO caveat F-12).
