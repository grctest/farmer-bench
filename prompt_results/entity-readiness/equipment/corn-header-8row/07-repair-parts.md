# 07 — Repair and parts

## Scope

Repair restores condition and clears grounding for a real price and delay;
`repairDowntimeDays` computes time from persisted damage; `repairToolEntries`
exposes a reachable repair path for this combine-mounted header; parts and
labour debited once; a broken header reaches repair; a second claim in the same
tick fails safely.

## Evidence matrix

| Gate | Tool / action | Source symbol | Evidence | Result |
|---|---|---|---|---|
| Repair tool exposed | `repair_machine` | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` (registered through `machinery.ts#machineryToolEntries`) | source-verified; committed-artifact F-07b | Pass — one provider-visible entry, hand-written schema |
| Repair reachable while broken | `repair_machine` | repair handler; `machineGrounded`; no ownership exception for headers | source-verified | Pass — a grounded/out-of-service header is repairable; `REPAIR_ALREADY_PENDING` stops double claim |
| Price and delay from state | `repair_machine` | `machineRepairQuote`, `repairDowntimeDays`, `dealerRepairQuoteCents` | source-verified | Pass — parts/labour from `fullConditionValueCents` × condition gain; dealer vs yard; express +50% / −1 day |
| Restores condition | engine | `repairMachine` → `withRecomputedResale` | source-verified | Pass — `condition + conditionGainApplied`, resale recomputed |
| Clears grounding | repair tool | `outOfService`/`readyTick` cleared on completion pass (`completeReadyRepairs`) | source-verified | Pass — machine out of service down to ready tick, then returns; activation re-gates on `machineGrounded` |
| One ledger debit | repair tool | `postOnceKeyedLedgerEntry` + `repairLedgerOnceKey` | source-verified | Pass — `hasLedgerOnceKey` checked before write; idempotent on replay |
| Parts consumption | `repair_machine` yard vendor | yard path consumes a `spare-parts` lot; `openRepairJob` gates on on-hand parts | source-verified | Pass |
| Repair downtime persisted | state | `repairTimeDays`, `repairVendor` stamps; invariants validate | source-verified | Pass |
| Observed repair state | `get_machinery_status` / observation | `outOfService`, `readyTick`, `repairTimeDays` published; `MACHINE_GROUNDED` notice enabling `repair_machine` | source-verified | Pass |
| Second claim same tick refused | `repair_machine` | `REPAIR_ALREADY_PENDING` when `outOfService && readyTick > ticks` | source-verified; committed-artifact F-07b | Pass — second call returns same state |

## Trace

`repair_machine` looks up the persisted header, computes `conditionGainApplied`,
prices the job with `machineRepairQuote` (which calls `repairDowntimeDays` and
`dealerRepairQuoteCents`), and refuses a second claim before any state write
(`REPAIR_ALREADY_PENDING`). It debits the `repairs` account once through the
once-keyed ledger guard, books `partsCents + labourCents`, stamps
`outOfService`/`readyTick`/`repairTimeDays`, and resumes paused work orders from
`resumeWorkOrderIds`. The Night completion pass calls `repairMachine`, which
applies `withRecomputedResale` and clears the grounding. The condition-band
alert names `repair_machine` as the recovery tool.

## Defects

- No entity-specific defect found. (The shop path prices the same job through
  `repairDowntimeDays`; §07 passes.)

## Runtime status

Not re-probed.
