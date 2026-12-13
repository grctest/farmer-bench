# Stage 8: Repair and parts

Verdict: **Functional**.

Trace: `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts:51`)
→ `machineRepairQuote` (`src/farmbench/engine/machinery.ts:1180`) →
`repairQuoteCents`/`repairDowntimeDays` → `outOfService`/`readyTick` →
`completeReadyRepairs` (`src/farmbench/engine/machinery-system.ts:1071`) →
`applyIdempotentRepair` (`machinery.ts:2655`).

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Parts 0/5 peak/2 baseline | `repairPartsDelayDays` `machinery.ts:1033-1039` | Matches | source-verified |
| Downtime 2 or 4 days | `repairDowntimeDays` `machinery.ts:1047-1075` | base 2 (gain ≤20) / 4, min 1 after modifiers | source-verified |
| Express 1.5× | `REPAIR_EXPRESS_MULTIPLIER` `machinery.ts:1030` | Matches | source-verified |
| Yard half cash, skill ≥0.5, 4 crew-hours | `machinery-repair.ts:39`; `machinery.ts:1215-1218`; gates `machinery-repair.ts:177, 223`; hours `489` | Matches | source-verified |
| Exact schema for full/express/yard | `repair_machine` input schema `machinery-repair.ts:61-100` | `express`, `vendor` and machine ids are admitted | source-verified |
| Rejected quote consumes no parts/days | gates `machinery-repair.ts:136-260` before posting `416` | No mutation | source-verified |
| Condition/hours recover to the quoted post-repair state | `machineRepairQuote` `machinery.ts:1201-1228`; `applyIdempotentRepair` `2655-2671` | Yes, capped at 100 | source-verified |
