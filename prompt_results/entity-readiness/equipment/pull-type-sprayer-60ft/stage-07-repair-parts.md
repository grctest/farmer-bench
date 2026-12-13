# Stage 7: Repair and parts

Verdict: **Functional**.

Trace: `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:51`)
→ `machineRepairQuote` (`src/farmbench/engine/machinery.ts:1180`) →
`repairQuoteCents`/`repairDowntimeDays` → `outOfService`/`readyTick` →
`completeReadyRepairs` (`src/farmbench/engine/machinery-system.ts:1071`) →
`applyIdempotentRepair` (`machinery.ts:2655`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| 2 or 4 downtime days + parts delay | `repairDowntimeDays` `machinery.ts:1047-1075`; `repairPartsDelayDays` `1033-1039` | base 2/4, +0 stocked, +5 peak, +2 otherwise, min 1 | source-verified |
| Express 1.5× | `REPAIR_EXPRESS_MULTIPLIER` `machinery.ts:1030` | 1.5 and one day shorter | source-verified |
| Yard half cash, skill ≥0.5, 4 crew-hours | `REPAIR_YARD_LABOUR_HOURS` `machinery-repair.ts:39`; half-labour `machinery.ts:1215-1218`; gates `machinery-repair.ts:177, 223`; hours `489` | Matches | source-verified |
| Rejected repair debits nothing | gates before posting (`machinery-repair.ts:136-260` vs `416`) | No ledger write | source-verified |
| Sprayer under repair cannot spray | `outOfService` gate `machine-capability.ts:124-131`; wear pass skip `machinery-system.ts:357-359` | Blocked and order paused | source-verified |
| Quote/condition post once | `repairCompletionKey`/`applyIdempotentRepair` `machinery.ts:2620-2671`; `repairResumeWorkOrderIds` | Duplicate returns unchanged | source-verified |

## Notes

- The repair downtime authority (0/5/2 parts days) is distinct from the shop's
  `partsLeadDays` (2/14/7); only the former prices `repair_machine`.
