# Stage 07 - Repair and parts

**Stage question:** Do `repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` give 2/4 days downtime plus parts delay 0/5/2, express 1.5x, and yard repair at half cash only with skill >= 0.5 and 4 crew hours; does a rejected repair debit nothing; can a tank under repair accept or cool milk?

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Exact file:line or symbol | Class | Verdict |
|---|---|---|---|
| Parts delay 0 stocked / 5 peak / 2 otherwise | `src/farmbench/engine/machinery.ts#repairPartsDelayDays` (lines 980-986) | source-verified | Confirmed |
| Downtime base 2 (<=20 gain) or 4, express -1, yard -1 | `src/farmbench/engine/machinery.ts#repairDowntimeDays` (lines 994-1022) | source-verified | Confirmed |
| Express 1.5x quote | `src/farmbench/engine/machinery.ts#repairQuoteCents` (lines 1025-1037) | source-verified | Confirmed |
| Yard half cash, skill gate, stocked part, 4 crew hours | `src/farmbench/tools/registry/machinery-repair.ts` lines 136-202, 279-302 | source-verified | Confirmed |
| Rejected repair debits nothing | `src/farmbench/tools/registry/machinery-repair.ts` returns before `applyEffects` (e.g. lines 283-285) | source-verified | Confirmed |
| Tank under repair is out of service and cannot cool | `machinery-repair.ts` sets `outOfService: true` (line 305); `bulkTankServiceable` (dairy-operations line 457) | source-verified | Confirmed |
| Ledger posts once | `applyEffects` post at `machinery-repair.ts` lines 346-372 | source-verified | Confirmed |

## Trace

`repair_machine {machineId, conditionGain, express, vendor, workerId}` -> validation/duplicate-pending guard -> vendor branch -> parts/inventory -> downtime/quote -> `repairMachine` condition write -> `outOfService: true`, `readyTick` -> `applyEffects` posts repairs/cash/inventory -> later `completeReadyRepairs` (Night) clears `outOfService`. While out of service `bulkTankServiceable` is false, so cooler capacity is 0.

## Source-verified specifics and gaps

- Every gate in the prompt is present and wired (source-verified).
- A repair in progress is idempotent-guarded by `REPAIR_ALREADY_PENDING` (lines 89-98).
