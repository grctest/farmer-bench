# 8. Repair and parts

## Scope anchor

`repairQuoteCents` prices repairs; parts delays are 0/2 baseline/5 peak-season
days; downtime 2 or 4 days; express at 1.5×; yard at half cash with skill ≥0.5
and 4 crew-hours. `repairToolEntries` exposes full/express/yard with an exact
schema; a rejected quote consumes nothing; restored condition and hours match
the quote when the weeder returns to service.

## Evidence matrix

| Gate | Source symbol / file | Current source behavior | Class |
|---|---|---|---|
| Tool & schema | `tools/registry/machinery-repair.ts#repairToolEntries` (line 53) `repair_machine` (line 57) | `machineId` required, `conditionGain` 1–100 default 20, `vendor` dealer|yard, `workerId`, `express` boolean; closed schema with `additionalProperties: false`. | source-verified |
| Quote math | `engine/machinery.ts#repairQuoteCents` (line 1090), `#dealerRepairQuoteCents` (line ~1105), `#machineRepairQuote` | Base quote = current resale basis × gain/100 (no double count), express ×1.5, yard = half cash with a stocked `spare-parts` lot credited to inventory. `repairPartsDelayDays`: 0 stocked, 5 peak, 2 baseline; `repairDowntimeDays`: base 2 (gain ≤20) or 4, minus 1 express, minus 1 yard, floored at 1. | source-verified |
| Rejection behavior | repair handler guards (lines 95-300) | Rejects `UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `OPERATOR_EXHAUSTED` (fatigue/injured/ill), `INSUFFICIENT_SKILL` (yard < 0.5), `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `ALREADY_SETTLED`. Every guard runs before any ledger, inventory or condition write, so a rejected call consumes nothing. | source-verified |
| Settlement | repair handler ~300-460; `postOnceKeyedLedgerEntry` | One once-keyed posting `repairs` debit = quote total, `cash` credit = labour leg and optional `inventory` credit = parts leg; `repairLedgerOnceKey` prevents replay; `assertStateInvariants` after mutation. | source-verified |
| Return to service | repair handler sets `outOfService`, `readyTick = readyTickAfterDays(ticks, downtimeDays)`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds` | `completeReadyRepairs` in `createMachinerySystem` (line 1122) returns the machine to service and resumes captured paused orders via `pausedWorkOrderIdsForMachine`; restored condition = min(100, old + gain); engine hours preserved. | source-verified |
| Yard crew | repair handler | Yard repair requires a stocked `spare-parts` lot, an employed hand with `skill ≥ 0.5` (or owner with fatigue < 90), and charges `REPAIR_YARD_LABOUR_HOURS = 4` through `updateWorkerDay` (overtime allowed). | source-verified |

## End-to-end trace

`repair_machine` → handler guards (no writes on rejection) → `machineRepairQuote`
→ `repairMachine` (condition + out-of-service) → ledger `postOnceKeyedLedgerEntry`
→ `assertStateInvariants`. Next ticks: `completeReadyRepairs` clears
`outOfService`, resumes paused orders; observation `get_machinery_status`
publishes condition, `repairTimeDays`, `readyTick`, `repairVendor`,
`repairResumeWorkOrderIds`.

## Verdict

**Fully functional (source-verified)** for repair/parts/downtime. Runtime not
probed.
