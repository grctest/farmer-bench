# Stage 6 — Alerts

`buildObservation`, payable/deadline alerts, finance notices, credit denials,
overdraft/distress warnings.

## Evidence matrix

| Gate | Result | Evidence class | Symbol / file:line |
| --- | --- | --- | --- |
| Exposed | Pass | source-verified | observation is part of every dispatch result |
| Reachable | Pass | source-verified | always |
| Executed | Pass | source-verified | `buildObservation` `src/farmbench/engine/observe.ts` |
| Effective | Pass | source-verified | payable items, deadlines, credit denial reasons |
| Observable | Pass | source-verified | `get_upcoming_obligations` returns `planningDeadlines`, `deadlineBasis` (`finance.ts:987-1005`) |
| Settled/durable | Pass | source-verified | derived each call |
| Repeatable | Pass | source-verified | pure |

## Trace

- Sources: `upcomingObligationItems`
  (`src/farmbench/engine/finance/obligations-night.ts`), `commercialDenialReason`
  `src/farmbench/engine/calibrated-finance.ts`, `applyOverdraftDistress`
  `src/farmbench/engine/credit.ts`.
- Next-tool hints: `enablingTool: 'get_credit_status'` / `'get_lender_status'`
  (`finance.ts:239-243,311,362,381`).
- Truncation: payables are horizon-sorted by `upcomingObligationItems`; the
  projection's `critical` flag (`finance.ts:1067`) preserves the highest-severity
  cash signal even when the item list is large.
- Rejection paths: credit denials are non-destructive reads.
- Gap: a clamped `repay_operating_line` (insufficient cash, `finance.ts:333`)
  returns silently with no notice; the deadline alerts are the only signal.
- Source symbols: `src/farmbench/engine/observe.ts#buildObservation`.

Stage verdict: **fully functional** (source-verified); one minor observability
gap on silent repayment clamping.
