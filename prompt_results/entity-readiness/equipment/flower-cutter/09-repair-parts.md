# 09 — Repair and parts

## Verdict for this stage

**Fully functional** on the source path.

## Evidence matrix

| Check | Source symbol | Result | Evidence |
|---|---|---|---|
| Repair quote | `machinery.ts#repairQuoteCents` | `round(resale · gain / 100)`, ×1.5 express | source-verified |
| Dealer quote basis | `dealerRepairQuoteCents` | uses `realisticResaleValueCents` (leased on condition basis) | source-verified |
| Downtime | `repairDowntimeDays` | base 2/4 + parts delay − express − yard, min 1 | source-verified |
| Parts delay | `repairPartsDelayDays` | in-stock 0, peak 5, else 2 | source-verified |
| Repair tool | `tools/registry/machinery-repair.ts#repairToolEntries` (line 53) | `repair_machine` (dealer/yard, express, workerId), `repair_structure` | source-verified |
| Rejected quote | `repair_machine` handler | `UNKNOWN_MACHINE`/`VALIDATION_ERROR`, no state write | source-verified |
| Condition/hours restore | `repairMachine` / `completeRepairJob` | condition gain applied; `completeRepairJob` clears `outOfService` | source-verified |
| Shop path | `shop.ts#openRepairJob` / `completeRepairJob` | stock gate, `repairDowntimeDays`, `repairQuoteCents` | source-verified |
| Resume paused work | `repairResumeWorkOrderIds` / `pausedWorkOrderIdsForMachine` | paused orders resume after repair | source-verified |

## Trace

1. `repair_machine { machineId, conditionGain, vendor, express }` computes
   `repairedCondition = min(100, condition + gain)` and refuses if no gain.
2. It prices via `dealerRepairQuoteCents` / `repairQuoteCents`, computes downtime
   via `repairDowntimeDays` (dealer queue + parts), and sets `outOfService` with a
   `readyTick`.
3. On the ready tick, `machinery-system` restores condition (`repairMachine`),
   clears `outOfService`, and resumes the paused work-order list.
4. A rejected quote (unknown machine, zero gain, bad condition gain) returns a
   specific code and leaves state unchanged.

## Proposed regression scenarios

- **Positive:** repair a 50-condition cutter by 20 points → cash debited,
  condition 70, `outOfService` cleared after downtime.
- **Negative:** `conditionGain: 0` → `VALIDATION_ERROR`, no ledger entry.
- **Retry:** repeating the same repaired job must not charge twice.
