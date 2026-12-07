# Stage 07 — Repair and parts

## Stage question

Does `repair_machine` price through the shared quote helpers, apply 2/4-day downtime plus parts delays with express and yard modifiers, require a spare-parts lot and a skilled worker for a yard repair, and debit NAV once?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | `repair_machine` registered once |
| Reachable | Pass | source-verified | Machine must exist, cash available, yard path needs parts + worker |
| Executed | Pass | source-verified | Handler computes downtime/quote, stamps `readyTick`, posts ledger |
| Effective | Pass | source-verified | Condition gain, out-of-service until `readyTick`, parts inventory consumed |
| Observable & recoverable | Pass | source-verified | Returns `costCents`, `publishedQuoteCents`, `valueGainCents`, `netNavCents`; refusals name the missing prerequisite |
| Settled & durable | Pass | source-verified | `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus` persisted |
| Repeatable & economical | Pass | source-verified | Express/yard multipliers deterministic; no double post |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Downtime formula | `src/farmbench/engine/machinery.ts#repairDowntimeDays` (`:994-1022`) | source-verified | Base 2 if gain ≤20 else 4; + parts delay; −1 express; −1 yard; floor 1 |
| Parts delay | `machinery.ts#repairPartsDelayDays` (`:980-986`) | source-verified | 0 stocked, 5 peak, 2 otherwise |
| Quote | `machinery.ts#repairQuoteCents` (`:1025-1037`) | source-verified | % of resale × gain; ×1.5 express |
| NAV delta | `machinery.ts#repairNetNavCents` (`:1082-1090`) | source-verified | Value gain − cost |
| Handler wiring | `src/farmbench/tools/registry/machinery-repair.ts:244-321` | source-verified | Uses all helpers; sets `readyTick` |
| Yard parts lot | `machinery-repair.ts:205-243` | source-verified | `PARTS_UNAVAILABLE` without `spare-parts` |
| Yard worker skill ≥ 0.5 | `machinery-repair.ts:182-188` | source-verified | `INSUFFICIENT_SKILL` |
| Yard crew hours | `machinery-repair.ts:289-302`; `REPAIR_YARD_LABOUR_HOURS` | source-verified | Charged through labour |
| Yard half cash quote | `machinery-repair.ts:279-282` | source-verified | `quotedCents / 2` plus parts value |
| One ledger post | `machinery-repair.ts:346-372` | source-verified | `repairs` debit = cost + parts; cash credit = cost; inventory credit = parts |
| Readiness from days | `machinery.ts#readyTickAfterDays` (`:1093-1101`) | source-verified | 4 phases per day |

## Full trace

- Public tool: `repair_machine` (`machinery-repair.ts:47`).
- Schema / registration: machinery domain, phase gating per registry; `vendor`, `express`, `workerId` accepted with aliases.
- Handler: machine lookup, bound-operator resolution, skill/fatigue gates, yard parts consumption, downtime and quote, cash check, condition write.
- Engine mutation: `withRecomputedResale` via `repairMachine`; `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`.
- Scheduler / Night: order pauses on `outOfService`; readiness clears at `readyTick` (`machinery-system.ts:1038-1054`).
- Observation: `get_machinery_status` exposes `repairTimeDays`, `repairVendor`, `partsStatus`, `readyTick`.
- Ledger / NAV: one balanced posting; `netNavCents` reports the asset uplift minus cash.
- Invariants: `readyTick` and repair fields are typed persisted state.

## Source-verified specifics and gaps

- A yard repair consumes a whole spare-parts unit and credits its value out of inventory; the `repairs` debit equals cash + parts so the posting balances.
- Express and yard are mutually meaningful: yard already subtracts a day and halves cash, express still applies its 1.5× quote.
- No runtime probe was performed.
