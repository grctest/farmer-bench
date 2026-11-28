# 03 — TTL boundary

## Question
At `AUTO_CANCEL_PAUSED_DAYS`, does a paused order cancel at the bound and not before?

## Documented intent
`lat.md/scheduler.md:53`: 21-day cap; `isPastAutoCancelThreshold` is the single comparator; cancel at exactly 21.

## Source-verified trace
`src/farmbench/engine/scheduler/carry-over.ts#AUTO_CANCEL_PAUSED_DAYS:30 = 21`; `#isPastAutoCancelThreshold:39-41` uses `>=`. Night pass `src/farmbench/engine/scheduler/index.ts:1898-1904` cancels when `pausedDays(...) >= 21` **inline** via `cancelWorkOrder`, with a owner-injury/unavailable exception (`:1903`). `autoResumeDecision:519` uses the helper (also `>=`). Numerically both agree: a pause of exactly 21 days cancels.

## Verdict
**WORKS numerically (Low).** The Night path duplicates the comparator instead of calling the shared helper, despite the doc claiming it is shared.

## Fix
Use `isPastAutoCancelThreshold(pausedDays(...))` at `scheduler/index.ts:1901`.

**Evidence:** source-verified (`carry-over.ts:30,39-41`, `scheduler/index.ts:1898-1904`, `scheduler.md:53` committed-artifact). No 21-day pause run was executed.
