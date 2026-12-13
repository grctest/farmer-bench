# Stage 7: Repair and parts

Verdict: **Functional**.

Trace: `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:51`)
→ `machineRepairQuote` (`src/farmbench/engine/machinery.ts:1180`) →
`repairQuoteCents`/`repairDowntimeDays` → out-of-service + `readyTick` stamps →
`completeReadyRepairs` (`src/farmbench/engine/machinery-system.ts:1071`) →
`applyIdempotentRepair` (`machinery.ts:2655`) → one repairs/cash posting.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Quote from condition gain × value | `repairQuoteCents` `machinery.ts:1078-1090`; `dealerRepairQuoteCents` `machinery.ts:1098-1108` | `round(resale × gain / 100)`; the same quote is shown and posted via `MachineRepairQuote.totalCents` (`machinery.ts:1159-1229`) | source-verified |
| 2 or 4 downtime days + parts delay | `repairDowntimeDays` `machinery.ts:1047-1075`; `repairPartsDelayDays` `machinery.ts:1033-1039` | base 2 (gain ≤20) / 4, +0 in stock, +5 peak, +2 otherwise, min 1 | source-verified |
| Express costs 1.5× | `REPAIR_EXPRESS_MULTIPLIER` `machinery.ts:1030` | 1.5, and saves one day | source-verified |
| Yard repair half cash, skill ≥0.5, 4 crew-hours | `REPAIR_YARD_LABOUR_HOURS` `machinery-repair.ts:39`; half-labour quote `machinery.ts:1215-1218`; skill gates `machinery-repair.ts:177, 223`; hours recorded `machinery-repair.ts:489` | Matches; yard requires an employed hand (or exempt owner) | source-verified |
| Rejected repair debits nothing | gates return before the quote/post block (`machinery-repair.ts:136-260` vs posting `416`) | No ledger write on refusal | source-verified |
| Planter under repair cannot plant | `outOfService` gate `machine-capability.ts:124-131`; machinery wear pass skips out-of-service `machinery-system.ts:357-359` | `MACHINE_OUT_OF_SERVICE` blocks binding; order pauses on breakdown | source-verified |
| Quote/condition post once | `repairCompletionKey`/`isRepairDuplicate`/`applyIdempotentRepair` `machinery.ts:2620-2671`; resume list `repairResumeWorkOrderIds` | Duplicate key returns unchanged machine | source-verified |

## Notes

- `repairDowntimeDays` and the shop's `partsLeadDays` are separate authorities
  (0/5/2 vs 2/14/7); the repair tool uses the former. The prompt's 0/5/2 claim
  matches the repair tool.
