# Stage 8 — Repair and parts

**Stage verdict: Fully functional.** Evidence: source-verified. No runtime probe.

`repair_machine` exposes full / express / yard paths through a hand-written closed schema. Quotes come from one authority (`machineRepairQuote`): parts delay 0 in stock / 5 peak / 2 baseline, downtime 2 or 4 days, express ×1.5 (one day saved), yard labour at half cash with `skill ≥ 0.5` and 4 crew-hours. A rejected quote consumes nothing; completion restores condition/hours/resale from the same record and resumes exactly the paused work orders captured at booking.

## Evidence matrix

| Gate | Verdict | Primary source symbol | Evidence class | Note |
|---|---|---|---|---|
| Exposed | Pass | `tools/registry/machinery-repair.ts#repairToolEntries` (55, `repair_machine` 57) | source-verified | Hand-written schema: `vendor` ∈ dealer|yard, `express`, `workerId`, `conditionGain`, `dry_run`. |
| Reachable | Pass | `machineRepairQuote`, skill/fatigue/parts gates (147–286) | source-verified | Yard needs employed worker skill ≥0.5 and stocked spare part; owner exempt from skill floor. |
| Executed | Pass | `repair_machine.invoke` (309–466); `machinery-system.ts#completeReadyRepairs` | source-verified | Ledger posted once via `repairLedgerOnceKey`; machine down until `readyTick`. |
| Effective | Pass | `repairMachine` (466–475), `withRecomputedResale` | source-verified | Condition/hours/resale restored; `outOfService` cleared at ready tick. |
| Observable/recoverable | Pass | `ALREADY_SETTLED`, `INSUFFICIENT_CASH`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `REPAIR_COMPLETED` | source-verified | Named codes and enabling tools; `repairResumeWorkOrderIds` persisted. |
| Settled/durable | Pass | `partsCents + labourCents = repairs` debit; once-key guard (322–334) | source-verified | Replay cannot double-post; resume list rewritten each job. |
| Repeatable/economical | Pass (technical) | `repairDowntimeDays`, `repairQuoteCents`, `isPeakRepairSeason` | source-verified | Economics published; viability not claimed. |

## Complete trace

- **Public tool/action + exact schema.** `repair_machine` domain `machinery`, action `repair`, phase `M/A/E`; schema declares `machineId`, `conditionGain`, `vendor` (`dealer`|`yard`), `express`, `workerId`, dry-run; `REPAIR_YARD_LABOUR_HOURS = 4` (39–40).
- **Registration and availability.** `repairToolEntries` spread into `machinery.ts` at 1608; entries at order 46 (`repair_machine`) and 46.5 (structure repair); provider-visible; `tool-codes.ts` registers all emitted codes.
- **Handler.** `repair_machine.invoke`: machine lookup, full-condition refusal, pending-job refusal, vendor validation (99–146); yard skill/parts/fatigue gates (147–286); `machineRepairQuote` (309–318); once-key `ALREADY_SETTLED` (322–334); published full-basis quote retained for audit while charged quote is NAV basis (335–341); insufficient cash returns state unchanged (342–351); yard worker hours booked only after gates (352–368); machine stamped `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `repairResumeWorkOrderIds` (369–390); ledger posts parts+labour; completion resumes the persisted paused orders.
- **Engine mutation.** `engine/machinery.ts#REPAIR_EXPRESS_MULTIPLIER = 1.5` (994), `#repairPartsDelayDays` (997–1003), `#isPeakRepairSeason` (1006–1008), `#repairDowntimeDays` (1011–1039), `#repairQuoteCents` (1042–1054), `#dealerRepairQuoteCents` (1062–1072), `#machineRepairQuote` (1129–1172), `#pausedWorkOrderIdsForMachine` (1178–1192), `#readyTickAfterDays` (1195–1203), `#repairMachine` (466–475).
- **Scheduler/Night caller.** `machinery-system.ts#completeReadyRepairs` clears `outOfService` at `readyTick`; `createMachinerySystem`'s completion pass resumes exactly `repairResumeWorkOrderIds`; scheduler emits `paused_operator` alerts naming `repair_machine` + `activate_work_order` (tools.md).
- **Persisted state and invariants.** Machine repair fields above; ledger once-key `repairLedgerOnceKey(machineId, jobKey)`; `labour.workers[].payAccruedCents`; `assertStateInvariants` post-invoke.
- **Observation/alert.** `get_machinery_status` publishes `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`, `readyTick`; `REPAIR_COMPLETED` → `activate_work_order` mapping (`observe-alerts.ts` 4428).
- **Ledger/NAV settlement.** `partsCents + labourCents` debited to `repairs`, cash credited; yard part leg credits inventory; `repairValueGainCents`/`repairNetNavCents` disclose the NAV effect; repair cannot compound NAV (`fullConditionValueCents` stable).
- **Exact source symbols.** `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`; `src/farmbench/engine/machinery.ts#machineRepairQuote`, `#repairDowntimeDays`, `#repairQuoteCents`, `#repairPartsDelayDays`, `#machineRepairQuote`; `src/farmbench/engine/ledger.ts#repairLedgerOnceKey`, `#hasLedgerOnceKey`.
- **Evidence class.** source-verified.

## Findings / resolved

- No open finding in this stage.

Back to the [pack index](README.md).
