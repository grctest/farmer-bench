# Stage 3 - Executed

**Gate:** dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Reply is seeded and lagged | `consult.reliability` stream (`consultation.ts:589-616`, `:1147`); `CONSULT_REPLY_READY` notice (`:756`) | source-verified |
| Accuracy is capped, not inflated | `accuracy * briefQuality` (`consultation.ts:496-497`) | source-verified |
| Bounded suggestion set | `investigate`, `treat`, `change_plan`, `seek_second_opinion`, `no_action` (`consultation.ts`) | source-verified |

## Trace

- Night: consult reply resolution in the Night pass
- Symbols: `CONSULT_REPLY_READY`
- Class: source-verified

## Assessment

Pass: lag and accuracy are real; a longer brief never exceeds the published accuracy.
