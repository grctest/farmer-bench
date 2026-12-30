# 7. Repair and parts

## Scope

`repair_machine` quote via `repairQuoteCents` and `repairNetNavCents`; downtime = 2 or 4 days + parts delay (0 in stock / 5 at peak / 2 otherwise) −1 express −1 yard floored at 1; express 1.5×; yard at half cash + stocked spare-parts lot + skill ≥0.5 for 4 crew-hours; NAV debits the true cost once.

## Evidence matrix

| Requirement | Exact source symbol(s) | Evidence class | Result |
|---|---|---|---|
| Repair quote via `repairQuoteCents` | `machinery.ts#repairQuoteCents` (1090); `#dealerRepairQuoteCents` (1110) | source-verified | Pass |
| NAV change via `repairNetNavCents` | `machinery.ts#repairNetNavCents` (1146); `#repairValueGainCents` (1130) | source-verified | Pass (nested `repairQuote.netNavCents` uses `totalCents`) |
| Downtime = 2 or 4 + parts 0/5/2 −1 express −1 yard, floor 1 | `machinery.ts#repairDowntimeDays` (1059), `#repairPartsDelayDays` (1045), `#isPeakRepairSeason` (1054) | source-verified | Pass |
| Express = 1.5× | `machinery.ts#REPAIR_EXPRESS_MULTIPLIER=1.5`, `repairQuoteCents` | source-verified | Pass |
| Yard = half cash + spare parts lot | `tools/registry/machinery-repair.ts#repair_machine` (line 57): `labourCents = Math.round(quotedCents/2)`, parts drawn from `inventory` product `spare-parts`; `PARTS_UNAVAILABLE` if absent | source-verified | Pass |
| Yard worker skill ≥0.5 for 4 h | `machinery-repair.ts` `found.skill < 0.5` → `INSUFFICIENT_SKILL`; `REPAIR_YARD_LABOUR_HOURS=4`; **owner-only path exempts skill** | source-verified | **Partial (F-UT75-06)** |
| NAV debits true cost once | `postOnceKeyedLedgerEntry(repairs: totalCents, cash: labourCents, inventory: partsCents)` keyed by `repairLedgerOnceKey`; re-call returns `ALREADY_SETTLED` | source-verified | Pass |
| Repair sets outOfService/readyTick | `repair_machine` sets `outOfService: true`, `readyTick: readyTickAfterDays(ticks, quote.days)`, `repairResumeWorkOrderIds` | source-verified | Pass |
| Completed repairs resume paused orders | `machinery-system.ts#completeReadyRepairs` (1122) resumes `repairResumeWorkOrderIds` (operator-held only) | source-verified | Pass |
| In-progress repair cannot be re-quoted | `REPAIR_ALREADY_PENDING` when `outOfService && readyTick > ticks` | source-verified | Pass |

## End-to-end trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `repair_machine` (order 46, M/A/E), hand-written schema: `machineId` (required), optional `conditionGain` (1..100, default 20), `vendor` (`dealer`/`yard`), `workerId`, `express`. `repair_structure` at 46.5 (not this stage). |
| Registration / availability | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`, spread into `machineryToolEntries`; phase-admitted M/A/E. |
| Handler | Checks machine, validates gain, `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, vendor, worker resolution (`NO_OPERATOR`/`OPERATOR_EXHAUSTED`/`INSUFFICIENT_SKILL`), spare-parts draw (`PARTS_UNAVAILABLE`), computes `machineRepairQuote`, checks cash (`INSUFFICIENT_CASH`), checks `repairLedgerOnceKey` (`ALREADY_SETTLED`), posts the once-keyed ledger entry, applies `repairMachine` (condition write through `withRecomputedResale`), sets outage fields and worker hours. |
| Engine mutation | `machine.condition`/`resaleValueCents`/`fullConditionValueCents`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds`, `expressRequested`; `state.inventory` parts quantity/value; `state.labour` worker pay/fatigue; `state.ledger`, `finance.cashCents`. |
| Scheduler / Night caller | `completeReadyRepairs` at the start of `createMachinerySystem` completes ready repairs (condition write, clear `outOfService`, resume `repairResumeWorkOrderIds`), plus `completeRepairJob` for shop jobs; scheduler `machineCapabilityVerdict` refuses `MACHINE_OUT_OF_SERVICE`. |
| Persisted state & invariants | As above; `assertStateInvariants` runs post-invoke in the dispatcher; `assertMachineSeams` bounds ids, `invariants-extra#assertConditions` bounds condition and service hours; money and inventory sweeps. |
| Observation / alert | `get_machinery_status` exposes `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`; `SERVICE_DUE`/`MACHINE_GROUNDED` map to `repair_machine`; paused orders name `repair_machine`. |
| Ledger / NAV settlement | `repairs` debit = parts + labour; `cash` credit = labour; `inventory` credit = parts; NAV change = restored resale − total cost. One once-keyed posting per (machine, job, condition, gain). |
| Exact source symbol(s) | `engine/machinery.ts#repairDowntimeDays`, `#repairQuoteCents`, `#dealerRepairQuoteCents`, `#repairValueGainCents`, `#repairNetNavCents`, `#machineRepairQuote`, `#repairMachine`, `#readyTickAfterDays`, `#pausedWorkOrderIdsForMachine`; `tools/registry/machinery-repair.ts#repairToolEntries`; `engine/machinery-system.ts#completeReadyRepairs`. |

## Findings

- **F-UT75-06 (Low)** — owner-only yard repair bypasses the skill ≥0.5 requirement, and the top-level `netNavCents` for a yard repair is computed from the labour-only `costCents` rather than `quote.totalCents` (see [findings-and-fixes.md](findings-and-fixes.md)).
- **F-UT75-07 (Low)** — same reconciliation seam: top-level `netNavCents`/`costCents` naming vs the `repairQuote` single authority.

## Stage status

**Partially functional** (source-verified): repair-as-time, express, parts, yard cost and once-keyed NAV debit are live; the yard owner skill exemption and top-level netNav reporting are inconsistent with the stated gate.
