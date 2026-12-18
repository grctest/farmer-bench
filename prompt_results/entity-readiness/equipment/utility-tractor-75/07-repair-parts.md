# Stage 7: Repair and parts

**Stage verdict: Fully functional** for the published repair mechanics (quote, downtime, parts delay, express, yard labour/skill gate, once-key settlement). The documented low-condition downtime band is not implemented (tracked as UT-M7 in stage 6). Evidence classes: **source-verified**; no **runtime-probed** claim.

## Fixed configuration reasoned about

Seed `ut75-audit-2026`; ruleset `realism_v1`; canonical opening (one `spare-parts` lot exists, so dealer repairs start with parts in stock); horizon 365 days / 1,460 ticks. No runtime probe.

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | `repair_machine` (46) and `repair_structure` (46.5) registered once; `manage_shop` separately. |
| Reachable | PASS | No availability predicate; the opening fleet can be repaired. |
| Executed | PASS | Handler builds one `machineRepairQuote`, posts once-keyed entries and stamps downtime. |
| Effective | PASS | Condition gain, downtime, parts consumption, resume list all persist. |
| Observable and recoverable | PASS | Quote breakdown, `REPAIR_ALREADY_PENDING`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `INSUFFICIENT_CASH`; status exposes `readyTick`, `repairTimeDays`, `partsStatus`, `repairResumeWorkOrderIds`. |
| Settled and durable | PASS | `postOnceKeyedLedgerEntry` with a job/condition key; `completeReadyRepairs` resumes persisted ids once. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

| Field | Detail |
|---|---|
| Tool/action and exact schema | `repair_machine` (`repairToolEntries`, order 46, action `repair`, phase `M/A/E`) with a hand-written closed `Type.Object` schema: `machineId`, optional `conditionGain` (1..100, default 20), `vendor` (`dealer`/`yard`), `workerId`, `express`. `repair_structure` (order 46.5) is a separate structure path. |
| Registration and availability predicate | `repairToolEntries` spread into `machineryToolEntries`; one registration; no `available()` predicate; phase `M/A/E`. |
| Handler | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` (repair entry invoke). |
| Engine mutation | `src/farmbench/engine/machinery.ts#machineRepairQuote` (one record: partsCents, labourCents, days, vendor, resume ids, gain applied, total), `#repairDowntimeDays`, `#repairPartsDelayDays`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairValueGainCents`, `#repairNetNavCents`, `#repairMachine`, `#pausedWorkOrderIdsForMachine`, `#readyTickAfterDays`. |
| Scheduler/Night caller | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs` at the start of the machinery pass; `runScheduledMaintenance` for the routine-service variant; shop completion `src/farmbench/engine/shop.ts#completeRepairJob`. |
| Persisted state and invariants | `machine.condition` (recomputed resale), `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`, `expressRequested`; spare-parts inventory lot; ledger once key `repairLedgerOnceKey(machineId, job:condition:gain)`. |
| Observation | `REPAIR_COMPLETED` notice; status fields above; tool data includes `chargedQuoteBasis: 'current_resale'`, `publishedQuoteBasis: 'full_condition'`, `netNavCents`, `valueGainCents`, `downtimeDays`, `labour`. |
| Ledger/NAV settlement | `repairs` debit of `quote.totalCents` = parts + labour; `cash` credit of labour; `inventory` credit of parts (yard). NAV condition gain through `withRecomputedResale`. |
| Exact source symbols | `src/farmbench/engine/machinery.ts#repairDowntimeDays`, `#repairPartsDelayDays`, `#isPeakRepairSeason`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairValueGainCents`, `#repairNetNavCents`, `#machineRepairQuote`, `#pausedWorkOrderIdsForMachine`, `#readyTickAfterDays`; `src/farmbench/engine/ledger.ts#repairLedgerOnceKey`, `#postOnceKeyedLedgerEntry`; `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`. |
| Evidence class | Source-verified. |

## Entity-specific checks

- **Downtime.** Base 2 days for `conditionGain <= 20`, else 4; plus parts delay (0 in stock, 5 peak season, 2 otherwise); minus 1 express; minus 1 yard; floored at 1. Peak season is days 110–150 and 270–310. The quote uses the actual applied gain (`min(100, condition + gain) − condition`), so a near-full machine gets a short job.
- **Express.** `REPAIR_EXPRESS_MULTIPLIER` 1.5 on the cash quote.
- **Yard.** Half the dealer cash quote as labour, plus a real spare-parts lot consumed at its per-unit book value; an employed worker must exist or be resolvable, with skill ≥ 0.5 and 4 crew hours accrued through `updateWorkerDay`. On owner-only farms, owner fatigue/worked hours are charged instead.
- **Once-only NAV.** The settlement key includes workshop job id (tick), condition and applied gain; a retry in the same tick returns `ALREADY_SETTLED`; a retry after the first returns `REPAIR_ALREADY_PENDING` while `readyTick` is in the future. A second posting cannot occur.
- **Resume list.** Every repair rewrites `repairResumeWorkOrderIds` (including empty), so a stale list cannot resume orders the new job did not pause; `completeReadyRepairs` resumes exactly those orders when the operator is still available and the field trafficable.
- **Parts status.** `in_stock` for yard or stocked dealer parts; `ordered` otherwise; `express` when express without stock.
- **Invariants.** Repair tool calls `assertStateInvariants` on the resulting state before returning.

## Findings

- UT-M7 (breakdown recovery / low-condition downtime) is recorded under stage 6 - see [findings-and-fixes.md](findings-and-fixes.md).
