# Stage 7 — Repair and parts (`till` implement)

**Stage verdict: Fully functional.** Evidence: source-verified; no runtime probe.

## Claim under test

`repairQuoteCents`, `repairDowntimeDays` and `repairToolEntries` give 2 or 4 days of downtime plus parts delay of 0 in stock / 5 at peak / 2 otherwise, express at 1.5× and yard repair at half cash only with skill ≥0.5 and 4 crew-hours. A rejected repair debits nothing, a plow under repair cannot till, and quote and condition change post once through the ledger.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `repair_machine` (two order slots 46/46.5) and yard/dealer quote readouts are provider tools | `tools/registry/machinery-repair.ts#repairToolEntries` | source-verified | Pass |
| Reachable | Yard repair checks operator skill ≥0.5 (`INSUFFICIENT_SKILL`) and fatigue (`OPERATOR_EXHAUSTED`); parts-in-stock gate returns `PARTS_UNAVAILABLE` | `machinery-repair.ts` L167–267 | source-verified | Pass |
| Executed | `machineRepairQuote` returns one authoritative record (parts/labour/days/vendor/resume ids); handler stamps `outOfService: true` and `readyTick` | `machinery.ts#machineRepairQuote` L1129–1163; `machinery-repair.ts` L370–372 | source-verified | Pass |
| Effective | Condition restored and resale recomputed from the stable basis; 4 crew-hours charged for yard repairs; downtime blocks binding | `machinery.ts#withRecomputedResale` L561–574; `machine-capability.ts#machineCapabilityVerdict` L185–196 | source-verified | Pass |
| Observable | `REPAIR_ALREADY_PENDING`, `NO_OPERATOR`, `INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `PRECONDITION_FAILED` codes are specific | `machinery-repair.ts` L99–357 | source-verified | Pass |
| Settled | Rejected calls return the original state (no debit); accepted call posts `partsCents + labourCents` once with `repairLedgerOnceKey` | `machinery-repair.ts` L118–357; `engine/ledger.ts#repairLedgerOnceKey`, `#hasLedgerOnceKey` | source-verified | Pass |

## Complete trace

- **Public tool / action + schema:** `repair_machine` (`machinery-repair.ts#repairToolEntries`), dealer and yard variants; `manage_shop`/`open_repair_job` sequence jobs against parts and bay hours (`engine/shop.ts`).
- **Registration / availability predicate:** rejection paths guard before any state write — unknown machine, full condition, already pending with `readyTick` in the future, skill/fatigue, parts, cash.
- **Handler:** `repair_machine` L99–466; `machineRepairQuote` computes `conditionGainApplied`, `days`, `labourCents` (yard = half quote), `partsCents`.
- **Engine mutation:** `repairMachine(machine, conditionGainApplied, costCents).machine` plus `outOfService: true`, `readyTick: readyTickAfterDays(...)`; work orders paused at repair are persisted as `repairResumeWorkOrderIds` and resumed by the Night completion pass (`machinery-system.ts#createMachinerySystem`, `machinery.ts#pausedWorkOrderIdsForMachine`).
- **Scheduler / Night caller:** `machineCapabilityVerdict` refuses a machine with `outOfService`/future `readyTick`; the Night pass resumes only the record the repair actually paused.
- **Persisted state / invariants:** machine condition/resale/full basis, `readyTick`, `repairResumeWorkOrderIds`, ledger once keys; invariants check safe-integer money and unique ids.
- **Observation / alert:** paused-order alert names both `repair_machine` and `activate_work_order` (`engine/observe.ts`); `REPAIR_ALREADY_PENDING` carries the ready tick.
- **Ledger / NAV:** accepted repair posts parts+labour once; quote and condition change share the one authority, so no double charge.
- **Exact source symbols:** `machinery.ts#repairQuoteCents` L1042–1054, `#REPAIR_EXPRESS_MULTIPLIER` L994, `#repairPartsDelayDays` L997–1003, `#repairDowntimeDays` L1011–1039, `#machineRepairQuote`; `tools/registry/machinery-repair.ts#repairToolEntries`, `REPAIR_YARD_LABOUR_HOURS = 4` L40.

## Source-derived arithmetic

`repairDowntimeDays` base = 2 if gain ≤20 else 4, plus parts delay (0 in stock, 5 peak, 2 otherwise), minus 1 if express, minus 1 if yard, floored at 1. Express quote = base × 1.5. Yard labour = round(quote/2); skill floor 0.5 and 4 crew-hours (`REPAIR_YARD_LABOUR_HOURS`). Peak season = days 110–150 and 270–310 (`isPeakRepairSeason` L1006). A condition-60 plow repaired to 100 (gain 40) in stock, dealer, non-express = 4 days; yard = 3 days at half labour. Pure-function arithmetic from current source.

## Findings

None open in this stage.

Back to the [pack index](README.md).
