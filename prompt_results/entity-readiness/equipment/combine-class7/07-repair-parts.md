# 07 — Repair and parts

**Stage verdict: Fully functional (source-verified).** The dealer/yard split,
parts delay, express multiplier, downtime floor, yard skill/parts/crew-hour
gates and the once-only NAV-consistent debit are all implemented.

## Evidence matrix

| Gate | Finding | Evidence | Class |
|---|---|---|---|
| Quote math | `repairQuoteCents` = conditionGain% of basis, express ×1.5; dealer quote uses current `realisticResaleValueCents`; `repairNetNavCents` = value gain − cost | `engine/machinery.ts#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairNetNavCents` | source-verified |
| Downtime | base 2 (gain ≤20) or 4; `+0` in stock, `+5` peak, `+2` otherwise; `−1` express, `−1` yard; floor 1 | `engine/machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason` | source-verified |
| Single quote record | `machineRepairQuote` returns `partsCents`, `labourCents`, `days`, `vendor`, `resumeWorkOrderIds`, `netNavCents`; `partsCents + labourCents = repairs` debit | `engine/machinery.ts#machineRepairQuote`, `#MachineRepairQuote` | source-verified |
| Express | +50% cost, −1 day | `engine/machinery.ts#REPAIR_EXPRESS_MULTIPLIER` | source-verified |
| Yard repair | half cash quote + one stocked `spare-parts` lot; worker skill ≥0.5 for 4 crew-hours; refuses `PARTS_UNAVAILABLE` / `INSUFFICIENT_SKILL` | `tools/registry/machinery-repair.ts` (`REPAIR_YARD_LABOUR_HOURS = 4`) | source-verified |
| Worker hours | yard repair accrues 4 h through `updateWorkerDay`; owner-only farm charges owner wellbeing | `tools/registry/machinery-repair.ts` | source-verified |
| Once-only post | `repairLedgerOnceKey` + `hasLedgerOnceKey` guard before any state write; `postOnceKeyedLedgerEntry`; `ALREADY_SETTLED` on replay | `engine/ledger.ts#repairLedgerOnceKey`, `#postOnceKeyedLedgerEntry`; `tools/registry/machinery-repair.ts` | source-verified |
| Pending-repair gate | `REPAIR_ALREADY_PENDING` while `readyTick` is in the future | `tools/registry/machinery-repair.ts` | source-verified |
| Downtime effect | repair sets `outOfService: true`, `readyTick`, `repairResumeWorkOrderIds`; completion resumes exactly the paused orders | `tools/registry/machinery-repair.ts`; `engine/machinery.ts#pausedWorkOrderIdsForMachine` | source-verified |
| NAV | `repairs` debit = `totalCents`, `cash` credit = labour, `inventory` credit = parts (balanced) | `tools/registry/machinery-repair.ts` ledger post | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool | `repair_machine` (`domain: machinery`, action `repair`, phase `M/A/E`) |
| Registration | `tools/registry/machinery-repair.ts#repairToolEntries` (order 46), wired into `machineryToolEntries` |
| Schema | hand-written `Type.Object` with optional `conditionGain` (1–100), `vendor` enum, `workerId`, `express` |
| Handler | validates machine, gain, vendor, worker, parts; computes quote; posts ledger once; writes machine downtime |
| Engine mutation | `repairMachine` → `withRecomputedResale`; `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds` |
| Scheduler / Night | `createMachinerySystem` completion pass clears downtime and resumes `repairResumeWorkOrderIds`; `runScheduler` refuses binding while `outOfService` |
| Persisted state | machine repair fields; inventory spare-parts lot decremented; labour worker `payAccruedCents`; ledger once key |
| Observation | `get_machinery_status` exposes `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`; repair result carries `repairQuote`, `valueGainCents`, `netNavCents` |
| Ledger / NAV | `repairs` debit, `cash` + `inventory` credits; NAV reads recomputed `resaleValueCents` |
| Invariants | `assertStateInvariants` is called inside the handler on the post state; condition/readyTick bounded |

## Findings

None. (Prompt's `conditionGain` default of 20 and express/yard rules all match.)

## Runtime

Not probed.

