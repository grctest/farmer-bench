# Stage 6 — Wear, service and breakdown

**Verdict: Partially functional.** The published wear, hazard, service and work-rate formulas are implemented, but they target the bound power unit; the plow's condition never changes soil effect or rate, the 500 km arm is dead in `standard`, and the maintenance preview understates settlement by ~17×.

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `applyMachineWear` = min(5, hours × wearFactor × 0.1 × weatherMultiplier) | `machinery.ts#applyMachineWear:175-198` | source-verified | Executed | Pass (formula) |
| Cold-season wearFactor 2 vs 0.5 mild; mud ×2.5, frozen ×1.6, forced ×1.5 | `machinery-system.ts:218,232,249`; `machinery.ts:79-89,95-118` | source-verified | Executed | Partial (CP12-005/012) |
| Service due at 100 h or 500 km | `machinery.ts#machineHoursUntilService:156-163`, `#MACHINE_SERVICE_DISTANCE_KM:338`, `#machineServiceOverdue:405-408`, `#recordMachineDistanceKm:1375`; `machinery-system.ts#applyMachineOdometer:973-988` | source-verified | Effective | **Fail (CP12-011)** |
| `runScheduledMaintenance` at 2% of value + 12,000¢ | `machinery-system.ts#runScheduledMaintenance:1139-1235`; `machinery.ts#machineMaintenanceCostCents:166-172` | source-verified | Executed | Pass (but CP12-008 preview mismatch) |
| `breakdownHazard` = min(0.25, 0.01 + 0.15 × conditionFactor × hoursFactor) | `machinery.ts#breakdownHazard:201-211` (global cap 0.6 at `machinery-system.ts:216`) | source-verified | Executed | Pass |
| `machineWorkRateFactor` = 1 at ≥70, 0.8–0.9 at 40–69, grounded <40 | `machinery.ts#machineWorkRateFactor:214-221`; `scheduler/index.ts:598-602` | source-verified | Effective | **Fail (CP12-003)** |
| Plow condition reduces real acres / changes soil | `scheduler/index.ts:567-602` (uses `order.machineId`); `crop-operations.ts:1091-1181` | source-verified | Effective | **Fail (CP12-003)** |
| Breakdown pauses the order with specific reason and recovery alert | `machinery-system.ts:262-275`; `observe-alerts.ts:1499` (`MACHINE_BREAKDOWN` → `repair_machine`) | source-verified | Recoverable | Pass |
| Condition write is single-writer and resale recomputed | `machinery.ts#withRecomputedResale:286-297` | source-verified | Settled | Pass |

## Full trace

- **Public tool/action + schema.** `schedule_maintenance` (`domain: machinery`, `action: schedule_maintenance`, `phase: E`, `order: 47`, `machinery.ts:639-644`), `get_machinery_status` (`*`), `repair_machine` (stage 7), `configure_machine` for tyre/weight. Generated schemas admit `machineId`.
- **Registration/availability predicate.** Single entry per tool in `machineryToolEntries`; `schedule_maintenance` only in evening phase; `availableToolsForState` applies phase and per-tool predicates.
- **Dispatcher path.** Normal validation/normalization; no caller-supplied economic values (prices derived from machine state).
- **Handler.** `schedule_maintenance` rejects duplicate scheduling and stamps `maintenanceScheduled` (`machinery.ts:645-675`) with a preview from `machineMaintenanceCostCents`.
- **Engine mutation.** Per-tick `createMachinerySystem.run` (`machinery-system.ts:150-374`): finds the active order by `machineId`, resolves `workWeatherContext`, computes cold risk, breakdown probability (capped 0.6), wear factor, `applyMachineWear`, tank draw, mud/cold stamps, then pauses broken/dry orders. Night calls `runScheduledMaintenance` (`:301-303`), `applyMachineOdometer`, `applyMachineLayUp`, `applyMachineColdExposure` (`:305-309`).
- **Scheduler/Night caller.** `runScheduler` consumes `machineWorkRateFactor(machine.condition)` on `order.machineId` (`scheduler/index.ts:598-620`); the machinery tick is in `CANONICAL_SYSTEM_ORDER` (`tick.ts:26`), orchestrated by `runTick:80`.
- **Persisted state + invariants.** `machine.condition`, `engineHours`, `lastServiceEngineHours`, `outOfService`, `readyTick`, `partsStatus`, `coldStartRiskPct`, `mudWorkHours`; `withRecomputedResale` keeps resale/NAV consistent; `assertStateInvariants` guards out-of-service/readyTick use.
- **Observation/alert.** `get_machinery_status` exposes `hoursUntilService`, `grounded`, `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct` (`machinery.ts:239-300`); `observe-alerts.ts:718` fires when service overdue; `MACHINE_BREAKDOWN` maps to `repair_machine` (`observe-alerts.ts:1499`).
- **Ledger/NAV settlement.** Scheduled maintenance posts `repairs` debit / `cash` credit once (`:1196-1213`) and restores condition to 100 (`:1190-1195`); breakdown/downtime has no cash until repair; wear lowers condition and resale via the single-writer path.
- **Evidence class:** source-verified; runtime not re-probed.

## Gaps carried forward
CP12-003, CP12-005, CP12-008, CP12-011. See `findings-and-fixes.md`.
