# Stage 2 - Deadlines

Do the severity-scaled 24-72 hour deadlines, late fines and the routine-vs-compounding split work?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `deadStockDeadlineHours` and `deadStockCompliance` are exported (`src/farmbench/engine/waste-system.ts:336-357`). |
| Reachable | Pass | Called by `disposalClock` and `staleDisposalClock` (`src/farmbench/engine/livestock-husbandry.ts:1507,1586-1587`). |
| Executed | Pass | Deadline interpolates 24-72 h by condition severity (`waste-system.ts:344-345`). |
| Effective | Pass | `disposalClock` returns `DISPOSAL_LATE` with `LATE_DISPOSAL_FINE_CENTS` (15,000) when past the window (`livestock-husbandry.ts:1507-1513`). |
| Observable/recoverable | Partial | The late fine is computed in the `husbandry_task dispose` handler (`src/farmbench/tools/registry/animal-care.ts:709,763`); the compounding path uses a different clock. |
| Settled/durable | Pass | Fine posts through the handler ledger. |
| Repeatable | Pass | Recomputed from persisted ordinal history each call. |

## Trace

- Public tool/action: `husbandry_task task=dispose` and Night compounding.
- Registration/availability: animal-care tool entries.
- Handler: `disposalClock` at `animal-care.ts:709`.
- Engine mutation: cash/ledger on a late fine.
- Scheduler/Night caller: `advanceDisposalCompounding` on Night.
- Persisted state/invariants: death movement ordinals and `care.recentTasks`.
- Observation/alert: deadline hours in the observation slice.
- Ledger/NAV: `fines` debit / `cash` credit.
- Source symbols: `src/farmbench/engine/waste-system.ts#deadStockDeadlineHours`, `#deadStockCompliance`, `src/farmbench/engine/livestock-husbandry.ts#disposalClock`.
- Evidence class: source-verified.

## Notes

Two clocks coexist: the one-shot `disposalClock` fine and the nightly geometric `disposalCompoundCharge`. They share the deadline helper but not their pricing, and the compounding path has the multi-death lateness defect recorded in DS-05.
