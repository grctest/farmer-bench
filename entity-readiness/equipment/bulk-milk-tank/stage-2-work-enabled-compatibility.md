# Stage 2 — Work enabled and compatibility

**Gate result: Partial.** `construct` is a real, registered operation and `checkMachineConfigure` is a live, dispatcher-reachable validator, but it validates only implement/header pairing — it does **not** bind the tank to a herd or a milking source. There is no `milk_storage` operation anywhere in source, and the 2,000 L catalog number is never enforced. An over-capacity "delivery" cannot queue or reject because no capacity check exists.

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| `construct` is a catalog operation and a work-order operation | source-verified | `src/farmbench/catalog/equipment.ts:8-29` (`EQUIPMENT_OPERATIONS`); `src/farmbench/engine/scheduler/work-orders.ts:16-42` (`WORK_ORDER_OPERATIONS`) | Exposed |
| No `milk_storage` operation exists in source or catalog | source-verified | exhaustive search: only `construct` in `equipment.ts:28` and `work-orders.ts:32`; no `milk_storage` token in `src/` | Exposed — **fails** |
| `configure_machine` exposes one registry entry, phase M/A/E, generated closed schema | source-verified | `src/farmbench/tools/registry/machinery-configure.ts:19-28`; `src/farmbench/tools/registry.ts:380-429` | Exposed, Reachable |
| `checkMachineConfigure` validates hp/capability/header crop scope and switch hours only | source-verified | `src/farmbench/engine/machinery.ts:463-524` | Executed — but not the advertised binding |
| Handler stamps attachment/header/options and charges switch time to a bound active order | source-verified | `machinery-configure.ts:28-425`, especially `:143-160` | Effective |
| 2,000 L exists only in catalog display name and `grain_tank_bu:null`; no capacity field | committed-artifact + source-verified | `equipment.json:854-879`; `equipment.ts:87-125` (no tank-capacity key) | Effective — **fails** |
| `storageCapacityAvailable` is called only by grain storage tools, never dairy | source-verified | `src/farmbench/engine/storage-logistics.ts:229-234`; callers `src/farmbench/tools/registry/storage.ts:711,717,1128,1156` | Effective — **fails** |
| `herd.productUnits` has only a non-negative invariant; no upper bound | source-verified | `src/farmbench/engine/state/invariants-livestock.ts:262-273` | Settled — **fails** |
| `collect` requires a `milking_parlor` or serviced robot, not the `bulk_tank` | source-verified | `src/farmbench/tools/livestock/registry-livestock.ts:723-743` | Reachable — **fails** |
| `construct` work orders have a tile-repair effect only | source-verified | `src/farmbench/engine/agronomy-field-weather.ts:183-196`; `src/farmbench/engine/crop-operations.ts:1010`; `src/farmbench/engine/scheduler/index.ts:227` | Executed — not tank work |

## Full trace

**Public tool / exact schema.** `configure_machine` (`machinery-configure.ts:22`, domain `machinery`, phase `M/A/E`, order 47.5). Provider schema (generated) keys from `input-schema-fallbacks.json`: `machineId`, `machine_id`, `attachmentId`, `headerId`, `cropId`, `operation`, `options`/`optionIds`/`option_ids`, `implementWeightKg`, `ballastKg`, `tyrePressureKpa`, `seedPlateId`. `start_work_order` (`src/farmbench/tools/registry/scheduler.ts:272-284`) accepts `operation` validated against `WORK_ORDER_OPERATIONS` (`src/farmbench/tools/registry-work-orders.ts:197`), so an agent can name `construct`, but there is no `milk_storage` action to name.

**Registration / availability predicate.** One `configure_machine` entry; uniqueness asserted at `src/farmbench/tools/registry.ts:432-441`. `availableToolsForState` (`:498-517`) applies phase/state filters; no domain prerequisite is declared for machinery tools. No placeholder/shadow registration.

**Handler.** `configure_machine` resolves attachment/header from catalog, calls `checkMachineConfigure` (`:143-153`), refuses `IMPLEMENT_INCOMPATIBLE`, then stamps `attachmentId`/`headerId`/factory options and charges switch hours to a bound active order (`:171-425`).

**Engine mutation.** Only machine `configure`, `attachmentId`, `headerId`, `implementWeightKg` and ledger charge for option price change. No herd, milking-source, or capacity seam is written. `herd.productUnits` remains the sole milk buffer (`src/farmbench/engine/livestock-tick.ts:1065`).

**Scheduler / Night caller.** `checkMachineConfigure` is also called at work-order activation (`src/farmbench/tools/registry-work-order-activation.ts`) to gate machine/operator pairing; `machineWorkRateFactor` and `machineGrounded` are consumed by `src/farmbench/engine/scheduler/index.ts:227` and `src/farmbench/engine/scheduler/machine-capability.ts`. Thus a `construct`-capable tank can be *bound* to a construct work order (e.g. a tile-repair order created at `agronomy-field-weather.ts:183-196`) but the completion effect repairs tile, not milk.

**Persisted state + invariants.** Machine pairing stamps survive ticks; `assertStateInvariants` enforces uniqueness and bounded machine fields. No invariant ties a tank to a herd or caps `productUnits` at 2,000.

**Observation / alert.** `get_machinery_status` publishes `attachmentId`, `headerId`, `calibrationDays` (`machinery.ts:289-290`). No tool reports tank volume/headroom because none is stored.

**Ledger / NAV settlement.** Options price posts through `applyEffects`; switch hours are time, not cash. No sale/capacity settlement is attached to configuration.

**Evidence class:** `source-verified` throughout; catalog rows `committed-artifact`. No `runtime-probed` evidence.

## Findings

- **BT-02 (Critical)** — the advertised 2,000 L buffer is catalog-only: no `milk_storage` operation, no shared persisted volume, no full-tank block, no pickup gate. Fix: add a `tankCapacityL` seam bound to the delivered bulk tank, cap `herd.productUnits` in `productUnitsPerHead` (`livestock-tick-helpers.ts:511-539`) and in `collectLivestock` (`registry-livestock.ts:744-752`), returning `TANK_FULL` with `enablingTool: manage_dairy`/pickup, and use `storageCapacityAvailable` on milk.
- **BT-01 (Critical, cross-stage)** — `checkMachineConfigure` does not bind tank→herd/milking source; the binding that does exist is a parlor gate on collect. Fix: persist a `tankMachineId` on the herd and require a delivered, serviceable bulk tank for cooling.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-02 | A herd with a 2,000 L tank and 1,950 L held accepts another 100 L only as 50 L; at 2,000 L `collect` rejects with `TANK_FULL` and names the pickup action; queued milk waits without minting inventory. | Current: `productUnits` grows past 2,000 with no rejection and no capacity field to compare against. |
| BT-01 | Configure a tank to herd H; `dairyTankTick` reads the tank's condition/capacity and milk cooling follows it; unbind → `COOLER_UNAVAILABLE` at collect. | Current: configuring the tank only changes attachment/option stamps; cooling is identical before and after. |
