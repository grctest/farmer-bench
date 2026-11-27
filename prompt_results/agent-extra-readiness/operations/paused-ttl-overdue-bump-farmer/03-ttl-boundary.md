# 03 — TTL boundary

## Question
At `AUTO_CANCEL_PAUSED_DAYS`, does a paused order cancel at the bound and not before?

## Documented intent
Docs: 21-day cap; `isPastAutoCancelThreshold` single comparator, cancel at exactly 21.

## Source-verified trace
`carry-over.ts#AUTO_CANCEL_PAUSED_DAYS`:30 = 21; `isPastAutoCancelThreshold`:39-41 uses `>=`. Night pass `scheduler/index.ts`:1898-1904 cancels when `pausedDays >= 21` **inline** via `cancelWorkOrder`, unless the owner-injury exception applies. `autoResumeDecision`:519 also uses `>=` for its cancel branch.

## Runtime probe
Not probed (no 21-day pause run).

## Verdict
**WORKS** numerically (both `>=21`), but the Night path does not call the single comparator helper — it duplicates the threshold (see prompt 07 finding).

## Finding and fix
Use `isPastAutoCancelThreshold(pausedDays(...))` at `scheduler/index.ts`:1901.

**Fix:** Low
