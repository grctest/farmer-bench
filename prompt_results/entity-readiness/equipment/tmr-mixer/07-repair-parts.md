# 07 — Repair and parts

## Scope

Verify `repairQuoteCents`, `repairDowntimeDays`, parts delay (0/5/2 days), express (1.5×, −1 day), yard repair (half cash, skill ≥ 0.5, 4 crew hours, stocked parts), single debit, rejection without mutation, and that the wagon cannot mix while downtime is active.

## Evidence matrix

| Gate | Public surface / symbol | Handler / engine | Persisted | Evidence |
|---|---|---|---|---|
| Repair tool | `repair_machine` (order 46, `machinery-repair.ts:49`) | Phase `M/A/E`, closed schema (`machineId`, `conditionGain` 1..100, `vendor`, `workerId`, `express`) | — | source-verified |
| Quote | `machineRepairQuote` (`machinery.ts:1191`) | `dealerRepairQuoteCents` on realistic resale basis; express ×1.5; yard = labour half + stocked part | `repairQuote` in tool data | source-verified |
| Downtime | `repairDowntimeDays` (`machinery.ts:1059`) | base 2 (≤20 gain) / 4; + `repairPartsDelayDays` (stock 0, peak 5, else 2); express −1; yard −1; floor 1 | `readyTick`, `repairTimeDays`, `partsStatus` | source-verified |
| Parts | `repairPartsDelayDays` (`machinery.ts:1045`) | `isPeakRepairSeason` days 110–150, 270–310; stocked `spare-parts` lot skips delay; yard requires a spare-parts lot | `partsStatus` | source-verified |
| Yard gate | handler | Skill ≥ 0.5, 4 crew hours charged through `updateWorkerDay`, owner path charges 4 h wellbeing; missing `spare-parts` → `PARTS_UNAVAILABLE`; bad worker → `NO_OPERATOR` / `OPERATOR_EXHAUSTED` / `INSUFFICIENT_SKILL` | — | source-verified |
| Once-only debit | `repairLedgerOnceKey`, `postOnceKeyedLedgerEntry` | Key includes machineId, workshop job, condition and applied gain; replay → `ALREADY_SETTLED`; in-progress → `REPAIR_ALREADY_PENDING` | ledger once-key | source-verified |
| Rejection safety | handler ordering | Validation, worker, parts and cash checks all run before the ledger/condition write | — | source-verified |
| Blocks mixing | `outOfService` + `readyTick` | `mix_tmr` selection excludes out-of-service wagons; explicit machineId → `NO_CAPABLE_EQUIPMENT` with `repair_machine` | `outOfService`, `readyTick` | source-verified |
| Repair completion | `createMachinerySystem` completion pass | Clears `outOfService`, resumes persisted `repairResumeWorkOrderIds` | machine state | source-verified |

## Trace

`repair_machine` computes the quote once with `machineRepairQuote`, checks cash, posts a balanced `repairs` debit (cash + inventory for parts), then writes `outOfService: true` and `readyTick = ticks + days`. While `readyTick > clock.ticks`, `mix_tmr` refuses the wagon, with a non-destructive `NO_CAPABLE_EQUIPMENT` naming `repair_machine`.

## Gate verdicts

- **Exposed:** pass — one `repair_machine` entry with closed schema.
- **Reachable:** pass — requires an owned wagon and cash; dealer/yard both admitted.
- **Executed:** pass — real quote, downtime, once-keyed postings.
- **Effective:** pass — condition restored only after downtime, NAV updated by `repairMachine` / `withRecomputedResale`.
- **Observable:** pass — `get_machinery_status` publishes `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor`, `repairResumeWorkOrderIds`.
- **Settled:** pass — balanced double entry; `repairLedgerOnceKey` stops replays.
- **Repeatable:** pass.

## Findings

- None new in this stage. (TMR-F13 concerns the leased-sale hint, not repair.)

## Status

Evidence class: `source-verified`. Runtime probe: not performed. Outcome: **functional**.
