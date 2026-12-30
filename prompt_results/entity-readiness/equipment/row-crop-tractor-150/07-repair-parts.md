# 7. Repair and parts

## Scope

Repair quote, downtime formula, express/yard pricing, spare-parts requirement, yard skill gate and single NAV/cash settlement.

## Trace

| Gate | Public tool/action | Registration / availability | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Quote | `repair_machine` | order 46, `M/A/E` | `machineRepairQuote` | `dealerRepairQuoteCents` (or `repairQuoteCents` for full-basis audit) + `repairNetNavCents` | — | quote returned in result | `repairQuote` | — | `engine/machinery.ts#repairQuoteCents`, `#repairNetNavCents` | source-verified |
| Downtime | `repair_machine` | `M/A/E` | `repairDowntimeDays` | base 2 (gain ≤20) / 4 (gain >20) + parts delay (0 stock / 5 peak / 2) − 1 express − 1 yard, floor 1 | Night completion at `readyTick` | `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus` | `repairTimeDays` exposed | — | `engine/machinery.ts#repairDowntimeDays` | source-verified |
| Express | `repair_machine {express:true}` | `M/A/E` | `repairQuoteCents` | `REPAIR_EXPRESS_MULTIPLIER` 1.5 on cash quote; −1 day | — | — | — | ledger cash debit once | `engine/machinery.ts#repairQuoteCents` | source-verified |
| Yard | `repair_machine {vendor:'yard'}` | `M/A/E` | handler | half the dealer quote; requires `spare-parts` lot (decrements it); worker skill ≥0.5; `REPAIR_YARD_LABOUR_HOURS` = 4; −1 day | — | inventory decremented; worker hours/fatigue | `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `OPERATOR_EXHAUSTED` | cash debit = labour; spare-parts inventory credit | `tools/registry/machinery-repair.ts` | source-verified |
| Single settlement | `repair_machine` | `M/A/E` | handler | `repairLedgerOnceKey` guard; `ALREADY_SETTLED` on replay | — | settles once | — | one ledger posting | `tools/registry/machinery-repair.ts` | source-verified |
| Resume | `repair_machine` | `M/A/E` | `pausedWorkOrderIdsForMachine` | stores `repairResumeWorkOrderIds`; completion resumes only those | Night completion pass | `repairResumeWorkOrderIds` persisted | — | — | `engine/machinery.ts#pausedWorkOrderIdsForMachine` | source-verified |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Quote via `repairQuoteCents` / `repairNetNavCents` | source-verified | `engine/machinery.ts` |
| Downtime arithmetic (2/4 + 0/5/2 − express − yard, floor 1) | source-verified | `repairDowntimeDays`, `repairPartsDelayDays` |
| Express 1.5× and −1 day | source-verified | `REPAIR_EXPRESS_MULTIPLIER` |
| Yard half price + spare-parts lot + skill ≥0.5 + 4 crew-hours | source-verified | machinery-repair.ts handler |
| NAV/cash debited once | source-verified | `repairLedgerOnceKey`, `hasLedgerOnceKey` |

## Stage verdict

**Fully functional** (source-verified) — all repair gates and the single-settlement guard are present and wired.
