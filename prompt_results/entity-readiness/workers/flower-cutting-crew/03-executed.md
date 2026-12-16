# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Per-cut posting executes | `postFlowerCutLabour` writes a keyed posting with hours and pay (`labor.ts:245-353`) | source-verified |
| Hours cap enforced | `withinOperatorDailyShiftCap` before posting (`labor.ts:296-310`) | source-verified |
| Pay accrues once per key | posting key dedupe (`flowerCutPostingKey`, `labor.ts:209-217`, `:267-268`) | source-verified |

## Trace

- Mutation: worker pay/fatigue, flowerCutLabour postings
- Symbols: `postFlowerCutLabour`, `recordOperatorHoursWorked`
- Class: source-verified

## Assessment

Pass: the posting itself is real and idempotent.
