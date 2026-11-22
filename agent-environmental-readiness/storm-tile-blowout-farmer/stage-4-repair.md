# Stage 4 — Repair

The persona must be able to order a repair that restores capacity at a cost. **The engine does this correctly, but the agent cannot initiate or price it.** Blowouts auto-create a `repair_tile` work order; the scheduler completes it and settlement restores the run and posts cash. There is no player-facing repair tool, no repair-cost quote in the probability/notice data surfaced to the agent, and the order is born `proposed`, so it needs manual activation.

## What works

- The blowout branch creates a real work order: `createWorkOrder` with `operation: 'construct'`, `effectData: { kind: 'repair_tile', repairCostCents }` (`src/farmbench/engine/agronomy.ts:616-641`; `construct` is a valid operation in `src/farmbench/engine/scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:15-38`; the effect kind is typed at `:183`).
- Work-order completion reaches a dedicated settlement handler: `applyFieldOperationCompletion` routes `effectData.kind === 'repair_tile'` (`src/farmbench/engine/crop-operations.ts:911-923`) to `applyTileRepairCompletion` (`src/farmbench/engine/crop-interventions.ts:129-184`), reached from the scheduler at `src/farmbench/engine/scheduler/index.ts:1192-1210`.
- Settlement is real, not a notice: `repairTileBlowout` clears `tileBlowout`/`outletBlocked` and restores `tileCondition ≥ 0.9` (`src/farmbench/engine/tile-drainage.ts:418-426`); `applyTileRepairCompletion` writes `lastTileInspectionDay`/`lastTileInspectionYear` (`:163-170`), posts a `Repair tile (<order>)` ledger entry debiting `structures` and crediting `cash` (`:142-161`), and recomputes `finance.cashCents` from the ledger (`:171-183`). The C2 wiring test asserts cash falls and the memo appears (`tests/unit/engine/c2-wiring.test.ts:114-126`).
- Re-blowout is suppressed while a repair is pending: the agronomy gate checks `state.workOrders`/`repairOrders` for an active `repair_tile` order (`agronomy.ts:576-583`), so a blown field is not re-blown repeatedly before repair.
- The enabling path is coherent for the adjacent outlet controls: `manage_water_ops` block/unblock actions mutate `drainage.outletBlocked`, and return `NOT_FOUND` with `enablingTool: 'install_tile'` when no tile exists (`src/farmbench/engine/water-operations.ts:358-389`; `src/farmbench/tools/registry/water-operations.ts:99-135`). [[lat.md/tool-domains#Work-order tools]]

## What is broken or missing for an AI agent

- **F-04 — no repair tool exists.** A repo-wide scan of `src/farmbench/tools` finds no `repair_tile` tool; only `install_tile` mentions tile (`registry/field-work.ts:872`). The agent cannot intentionally order a repair, choose a cheaper contractor, or decide *not* to repair; it can only react to the engine's auto-queued order. [[lat.md/tool-catalog#Info, compliance, and systems]]
- **The auto order is `proposed`.** `createWorkOrder` sets `status: 'proposed'` (`work-orders.ts:346,406`), so the repair does not execute until the agent calls `activate_work_order` with a machine/operator. `buildObservation` does surface proposed orders as alerts naming `activate_work_order` (`src/farmbench/engine/observe.ts:900-919`), so the path is reachable — but a missed alert leaves capacity degraded all season.
- **Repair economics are invisible.** `tileBlowoutRepairCostCents` (`tile-drainage.ts:390-397`) is used only inside `applyTileBlowout` (`:405`) to populate the work order; no read tool or notice data quotes the cost, the post-repair capacity, or the lost field-days, so the agent cannot make a cost/benefit decision.
- **`repairTileBlowout` restores condition to ≥ 0.9, not to 1.0** (`tile-drainage.ts:422-425`), and condition never decays (`decayTileCondition` has no caller), so "restored capacity" is a fixed approximation and repeated blowouts ratchet condition down until the repair floor.

## How to fix

1. Add a `repair_tile` work-order tool (domain `field_work`) that accepts `field_id`, validates `tileBlowout === true` and funds, calls `createWorkOrder` with `kind: 'repair_tile'` and `repairCostCents: tileBlowoutRepairCostCents(field)`, and uses the existing `maybeActivateCropWorkOrder` binding/queueing so it runs without a second manual step.
2. Include `repairCostCents`, `capacityBeforeMmPerDay`, `capacityAfterMmPerDay` and `enablingTool: 'repair_tile'` in the `TILE_BLOWOUT` notice and in the repair-order alert.
3. Wire `decayTileCondition` into the annual/condition roll and decide explicitly whether repair should restore to 1.0 or to the documented 0.9 floor; make the choice observable via `get_field_status`.

## Evidence

Source-verified: `agronomy.ts:576-641`; `work-orders.ts:15-38,183,346,406`; `scheduler/index.ts:1192-1210`; `crop-operations.ts:911-923`; `crop-interventions.ts:17,38-41,129-184`; `tile-drainage.ts:390-397,400-426`; `observe.ts:900-919`; `water-operations.ts:358-389`; `registry/water-operations.ts:99-135`; `tests/unit/engine/c2-wiring.test.ts:104-126`. Runtime dispatcher probe unavailable (environment EIO), see folder README.
