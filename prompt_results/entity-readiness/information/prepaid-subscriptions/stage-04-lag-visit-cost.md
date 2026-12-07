# Stage 4 - Lag and visit cost

`advisedLagDays` and `advisedVisitCostCents` change the read's timeliness and cost without
disclosing hidden truth.

## Evidence matrix

| Gate | Result | Evidence (file:line) | Evidence class |
| --- | --- | --- | --- |
| Exposed - visit cost | Pass | `advisedVisitCostCents` surfaces as `costCents`/`publishedCostCents`/`subscriptionWaiver`, info-advice.ts:734-737 | source-verified |
| Exposed - lag | Pass | `lagDays`/`publishedLagDays`/`dueAt`, info-advice.ts:749-753 | source-verified |
| Executed - fee waiver | Pass | covered source -> 0, info-subscriptions.ts:172-182; used info-advice.ts:445-450 | source-verified |
| Executed - lag reduction | Pass | max `lagReductionDays` among covering feeds, info-subscriptions.ts:190-204; used info-advice.ts:537-542 | source-verified |
| Effective - timeliness | Pass | `dueAt` from `lagDays`; `stalenessMultiplier = 1 + lagDays*0.15`, info-advice.ts:578, :751-753 | source-verified |
| Effective - cost | Pass | ledger skipped when `visitCostCents <= 0`, info-advice.ts:626-645 | source-verified |
| Waiver label | Partial | `subscriptionWaiver: visitCostCents === 0` is true for free sources even without a subscription, info-advice.ts:736 | source-verified |
| No truth leak | Pass | lag only shifts delivery; truth stays internal, info-advice.ts:596-611 | source-verified |
| Observable | Pass | `costCents`, `publishedCostCents`, `subscriptionWaiver`, `lagDays`, `dueAt` returned | source-verified |
| Repeatable | Pass | recomputed per call from active records | source-verified |

## Trace

- Public tool/action: `get_advice` (info-advice.ts:238).
- Registration/availability: phase `*`, observe domain, no predicate; explicit schema
  info-advice.ts:246-270.
- Handler: info-advice.ts:273-801.
- Engine mutation: advice read, pending request, request key (info-advice.ts:613-724).
- Scheduler/Night: due signals delivered at `dueAt`.
- Persisted state/invariants: `adviceReads`, `pendingAdviceRequests`.
- Observation/alert: returned lag/cost fields.
- Ledger/NAV: visit fee, info-advice.ts:626-645.
- Symbols: `advisedVisitCostCents`, `advisedLagDays`.
- Evidence class: source-verified; runtime not re-probed.

## Notes

Both effects are source-bound and consequential: a covered feed waives the fee and shortens the
lag, which both advances `dueAt` and lowers the staleness noise term. The cosmetic defect is
that free sources always report `subscriptionWaiver: true` (SUB-01, Low).
