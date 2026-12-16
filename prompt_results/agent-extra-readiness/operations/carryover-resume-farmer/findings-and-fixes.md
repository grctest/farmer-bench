# Findings and fixes — carry-over and resume

Verdict **READY-WITH-GAPS**: gates, hold and caps are enforced on live Night passes, but the
cap boundaries disagree, the documented single comparator is bypassed, and two refusals are
harness faults.

## F1 [Medium] Resume-decision refusals escape as `HARNESS_ERROR`

- **Where:** `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` throws `TypeError` for a non-paused order (carry-over.ts:648); `#reassignStaleMachine` throws `TypeError` (:427); `#parseResumeConditions` throws `RangeError` (:160-194). `src/farmbench/tools/tool-codes.ts#classifyToolError` maps all of these to `HARNESS_ERROR` (`harness: true`, tool-codes.ts:912-928), applied at `src/farmbench/runner/dispatcher.ts:1558`.
- **Why:** agent input errors are attributed to the harness.
- **Fix:** throw `FarmBenchValidationError`/`FarmBenchError('VALIDATION_ERROR', ...)` with the offending key.
- **Evidence:** source-verified.

## F2 [Medium] Pause TTL and overdue cap use different boundaries

- **Where:** `#isPastAutoCancelThreshold` uses `daysPaused >= AUTO_CANCEL_PAUSED_DAYS` (carry-over.ts:99-101); `#overdueCancelDue` uses `overdueDays(...) > OVERDUE_AUTO_CANCEL_DAYS` (:550-559).
- **Why:** the constants both equal 21 and the second is documented as mirroring the first, yet an overdue order survives one extra day. `#isStale` similarly uses strict `>` against the published countdown in `observe.ts:3767`.
- **Fix:** use `>=` consistently (or document each deliberate strictness) and share one comparator.
- **Evidence:** source-verified.

## F3 [Low] Night TTL bypasses the documented comparator

- **Where:** `scheduler/index.ts:2360-2364` compares `pausedDays(...) >= AUTO_CANCEL_PAUSED_DAYS` inline; `isPastAutoCancelThreshold`'s doc claims both paths call it.
- **Why:** two comparisons can drift independently.
- **Fix:** call `isPastAutoCancelThreshold` in the Night pass.
- **Evidence:** source-verified.

## F4 [Low] Resume-condition failures share one code

- **Where:** `autoResumeDecision` hold with `code: 'FIELD_NOT_TRAFFICABLE'` for both a closed work window and a failed gate (carry-over.ts:690-737).
- **Why:** the agent cannot tell which condition blocked it from the code.
- **Fix:** add `failedCondition` to the hold payload.

## F5 [Low] No boundary tests

- **Where:** no committed test pins the exact day at which machine hold, pause cap or overdue cap fires.
- **Fix:** add day 4/5/6, 20/21/22 boundary tests.
- **Evidence:** committed-artifact (test inventory).

## Verified working

- **source-verified** resume conditions persist and are re-validated against state-derived observations (carry-over.ts:201-290; scheduler/index.ts:1837-1849).
- **source-verified** the Night pass releases stale machines after the hold and cancels stale/overdue orders with notices (scheduler/index.ts:2360-2427).
- **source-verified** the overdue bump is capped at `OVERDUE_BUMP_CAP` (7) and anchored across the year boundary (scheduler/index.ts:2386-2432).
- **source-verified** `resumeWorkOrder` runs only after `autoResumeDecision` returns `resume` (scheduler/index.ts:1854-1862; registry/scheduler.ts:403).
