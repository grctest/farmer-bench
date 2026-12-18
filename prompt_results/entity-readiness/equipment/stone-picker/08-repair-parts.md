# Stage 8: Repair and parts

**Stage verdict: Fully functional.** Evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `repair_machine` (dealer/yard/express args), `schedule_maintenance`, `get_machinery_status` |
| Reachable | PASS | skill ≥0.5, employed worker, stocked parts, cash and condition-gain gates |
| Executed | PASS | quote → days/downtime → outOfService/readyTick → resume list; Night completion clears service |
| Effective | PASS | restored condition/hours match the quote; NAV ups and cash posts share one authority |
| Observable and recoverable | PASS | `partsStatus`, `repairTimeDays`, `repairResumeWorkOrderIds`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL` |
| Settled and durable | PASS | parts inventory and cash posted once via `applyEffects` |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tools/schema:** `repairToolEntries` (`tools/registry/machinery-repair.ts` line 53) exposes `repair_machine` (line 57) with exact closed schema `machineId`, `conditionGain` (1–100, default 20), `vendor` (`dealer`/`yard`), `workerId`, `express`; `repair_structure` (line 502) and `recalibrate_sensor` (line 652) are unrelated to the picker. `schedule_maintenance` lives in `machineryToolEntries` (line 1612). The three repair routes — dealer, yard, express — are arguments of the single `repair_machine` entry, all admitted by the exported schema.
- **Registration/availability:** phase `M/A/E`; `repair_machine` refuses `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `INSUFFICIENT_SKILL` (<0.5 for yard), `PARTS_UNAVAILABLE` (yard needs a stocked spare-parts lot), `OPERATOR_EXHAUSTED`, `INSUFFICIENT_CASH`, `ALREADY_SETTLED` (lines 121–445). `REPAIR_YARD_LABOUR_HOURS = 4` (line 40) is charged and skill-checked; the owner cannot bypass the yard skill/fatigue gate by omitting `workerId` (lines 187–248).
- **Quote math (`machinery.ts`):**
  - `repairPartsDelayDays` = 0 stocked / 5 peak-season / 2 baseline (lines 997–1003); `isPeakRepairSeason` days 110–150 and 270–310 (line 1006).
  - `repairDowntimeDays` base 2 (gain ≤20) or 4, plus parts delay, minus 1 for express and minus 1 for yard, floored at 1 (lines 1011–1039).
  - `repairQuoteCents` = `max(1, round(resale × gain/100))` × 1.5 when express (`REPAIR_EXPRESS_MULTIPLIER = 1.5`, lines 994, 1042–1054); `dealerRepairQuoteCents` prices against current NAV (line 1062).
  - `machineRepairQuote` (line 1129) returns `partsCents`, `labourCents` (yard = half quote + stocked part), `days`, `vendor`, `resumeWorkOrderIds`, `conditionGainApplied`, `totalCents` in one record.
- **Handler/engine mutation:** `repair_machine` quotes via `machineRepairQuote`, rejects a rejected quote without posting (`ALREADY_SETTLED`/cash guards before `applyEffects`), posts `partsCents + labourCents` as the repairs-account debit with cash/inventory credits, sets `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor` and `repairResumeWorkOrderIds` (lines 294–491). Night completion (`machinery-system.ts` lines 269–270) applies `repairMachine` condition gain and clears service clocks; `pausedWorkOrderIdsForMachine` (`machinery.ts` line 1178) and `machinery-system.ts` resume the exact persisted list.
- **Scheduler/Night caller:** `createMachinerySystem` calls `completeReadyRepairs(next, clock)` at the top of its run (line 269); breakdowns generate a quote with `conditionGain: 20` and current `partsInStock`/`peakSeason` (lines 488–495).
- **Persisted state/invariants:** `machine.condition`, `engineHours` unaffected except by service; `outOfService`, `readyTick`, `repairResumeWorkOrderIds`, ledger, parts inventory; invariants after invoke/tick.
- **Observation/alert:** `get_machinery_status` shows `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`; rejection codes are specific and non-destructive.
- **Ledger/NAV settlement:** one balanced posting per job; `repairValueGainCents`/`repairNetNavCents` (`machinery.ts` lines 1078–1102) keep book consistent with cash.

## Entity-specific checks

- Parts at 0/5 peak-season/2 baseline — **PASS** (`repairPartsDelayDays`).
- Downtime 2 or 4 days, express 1.5× cost / one day faster, yard half cash with skill ≥0.5 and 4 crew-hours — **PASS**.
- `repairToolEntries` exposes all three paths with an exact schema — **PASS** (dealer/yard/express as args of `repair_machine`; schema closed).
- A rejected quote consumes nothing — **PASS** (guards precede `applyEffects`).
- Restored condition/hours match the quote when the picker returns to service — **PASS** (`completeReadyRepairs` applies `repairMachine` with the recorded gain; service resets hour/odometer clocks).

## Findings

None stage-specific.

## Resolved since prior audit

No prior stage-8 finding.

Back to the [pack index](README.md).
