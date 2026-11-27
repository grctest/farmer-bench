# Stage 6 — Wear, service and breakdown

**Gate result: Partial.** The published wear, hazard, grounding and service-cost helpers are live on work-order progress, and cold-season wear is 2 vs 0.5 mild. But a machine must have an *active work order with progress this tick* to wear or break, `construct` work orders for a tank do not exist in practice, and a degrading tank's condition never reaches cooling math. Service is driven by a manual flag, not by the 100 h/500 km due thresholds.

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| `applyMachineWear` = min(5, hours × wearFactor × 0.1 × weatherMultiplier) | source-verified | `src/farmbench/engine/machinery.ts:175-198`; `weatherWearMultiplier` `:95-118` | Executed, Effective |
| Cold wearFactor 2 / mild 0.5; mud ×2.5 / frozen ×1.6 / forced ×1.5 | source-verified | `src/farmbench/engine/machinery-system.ts:218`, `:174-183`; `machinery.ts:74-118` | Effective |
| `breakdownHazard` = min(.25, .01 + .15×((100-condition)/100)×min(1,hours/10)) | source-verified | `machinery.ts:201-211`; caller `machinery-system.ts:204-227` (0.6 cap after neglect/cold uplift) | Effective |
| `GROUNDED_CONDITION=40`, `machineGrounded` | source-verified | `machinery.ts:332`, `:401-403`; callers scheduler `machine-capability.ts`, `registry.ts:248` | Effective |
| `machineWorkRateFactor` 1≥70, 0.8–0.9 at 40–69, below 40 grounded | source-verified | `machinery.ts:214-221`; caller `src/farmbench/engine/scheduler/index.ts` | Effective on work, not cooling |
| Service at 100 engine-hours or 500 km via `machineHoursUntilService` / `MACHINE_SERVICE_DISTANCE_KM` | source-verified | `machinery.ts:151-163`, `:338`; `runScheduledMaintenance` driven by flag `machinery-system.ts:1141-1145` | Reachable — **fails** |
| `runScheduledMaintenance` charge is condition-gain × full value + fees, not published 2% + 12,000 | source-verified | `machinery-system.ts:1151-1164`; `machinery.ts:166-172` | Effective, economic mismatch |
| Condition never reaches `dairyTankTick`/`coolerForHerd` | source-verified | `livestock-tick.ts:992-1005`; `dairy-operations.ts:222-245,274-292` | Effective — **fails** |

## Full trace

**Public tool / exact schema.** `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:184`) publishes `condition`, `engineHours`, `hoursUntilService`, `grounded`, `delivered`, `outOfService`, `mudWorkHours`, `weatherWearDeltaPct`. `schedule_maintenance` (`machinery.ts:639`, phase **E** only) provider keys include `machineId`/`machine_id`; `repair_machine` (stage 7); `manage_shop` service/inspection (`src/farmbench/engine/shop.ts` + `tools/registry/shop.ts`) lists due work from `machineHoursUntilService`.

**Registration / availability predicate.** All single entries; `schedule_maintenance` is evening-only (`phase: 'E'`), others M/A/E or `*`. No machinery `available` predicate. `shopToolEntries` provides `manage_shop`.

**Handler.** `schedule_maintenance` sets `machine.maintenanceScheduled = true` and reports `costCents: machineMaintenanceCostCents(machine)` (`machinery.ts:665-675`). `applyMachineWear` composes the new condition and recomputes resale in one write (`machinery.ts:186-198`, `:286-298`). `rollBreakdown` draws on the `machinery` RNG stream keyed by seed/day/phase/machine (`machinery.ts:224-241`).

**Engine mutation.** In `createMachinerySystem`, only a machine with an active order whose `lastProgressTick === clock.ticks` and `lastProgressHours > 0` is processed (`machinery-system.ts:159-167`). It computes weather context from field soil/weather (`:97-140`), `freezing` (`:181`), cold risk (`:182-185`), probability (`:204-217`, capped 0.6), wear factor (`:218`), and applies wear (`:232` for breakdown, `:249` otherwise). A breakdown sets `outOfService: true`, `readyTick`, `partsStatus`, `workshopJobId` (`:230-247`) and pauses the bound work order (`:262-290`). Night passes run maintenance, odometer, lay-up, exposure (`:301-309`).

**Scheduler / Night caller.** `machineWorkRateFactor` and `machineGrounded` gate/prolong work orders in `src/farmbench/engine/scheduler/index.ts` and `machine-capability.ts`; `applyMachineWear` also called from `src/farmbench/engine/scheduler/index.ts` for scheduler-posted wear. `runScheduledMaintenance` is called only at night (`machinery-system.ts:301-303`).

**Persisted state + invariants.** Condition, engine hours, `lastServiceEngineHours`, `outOfService`, `readyTick`, `mudWorkHours`, `weatherWearDeltaPct`, `maintenanceScheduled` persist on the machine. `assertStateInvariants` validates machine id uniqueness and numeric bounds. `MACHINE_SERVICE_DISTANCE_KM` is tracked only by trucks via `recordMachineDistanceKm` under `realism_v1` (`machinery.ts:1375-1389`, `machinery-system.ts:973-987`) — a bulk tank never accumulates km.

**Observation / alert.** `get_machinery_status` publishes due hours and grounding; observation surfaces paused work orders with `repair_machine` + `activate_work_order` recovery (`tools.md`, `observe.ts`). No alert says a tank's condition is degrading milk cooling because condition is not read there.

**Ledger / NAV settlement.** Wear recomputes resale basis (`withRecomputedResale` → `realisticResaleValueCents` → `scoring.ts:461` machinery NAV). Breakdown wear itself posts no cash; repair does (stage 7). Scheduled maintenance posts `repairs` debit / `cash` credit once (`machinery-system.ts:1196-1213`).

**Evidence class:** `source-verified`; no `runtime-probed` evidence.

## Findings

- **BT-01 (Critical, cross-stage)** — condition/grounding never affects cooling. Fix: feed `machineWorkRateFactor(condition)` or an explicit cooler-capacity multiplier from the bound tank into `coolerForHerd`/`dairyTankTick`, and set `working: false` when `machineGrounded(tank)`.
- **BT-05 (High)** — `schedule_maintenance` quotes `machineMaintenanceCostCents` (2% + 12,000; 56,000¢ for a new tank) but `runScheduledMaintenance` charges `repairQuoteCents(fullValue, appliedGain) + 12,000` with a 56,000 floor (e.g. condition 95 → 122,000¢; condition 50 → ~1.1M¢). Fix: charge exactly `machineMaintenanceCostCents(machine)` or report the same formula in the tool.
- **BT-13 (Medium)** — service is not auto-due at 100 h / 500 km; `machineHoursUntilService` and `MACHINE_SERVICE_DISTANCE_KM` are advisory readouts. Fix: have `runScheduledMaintenance` or `manage_shop maintenanceDue` flag/notify at the threshold with an enabling tool.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-01 | Tank condition drops to 35 (`machineGrounded` true); herd cooler `working` false, milk warms and dumps; repair restores condition ≥40 and cooling resumes. | Current: condition 35 tank still cools at full default capacity because cooling reads only `herd.cooler`. |
| BT-05 | `schedule_maintenance` reports 122,000¢ and the night charge is 122,000¢ — identical. | Current: tool reports 56,000¢ while night debits 122,000¢ at condition 95. |
| BT-13 | At 100 engine-hours an alert names `schedule_maintenance`/`manage_shop`; no flag needed. | Current: hours accumulate past 100 with no automatic due trigger for a tank. |
