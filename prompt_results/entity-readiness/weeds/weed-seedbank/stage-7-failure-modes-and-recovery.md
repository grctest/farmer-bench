# Stage 7 - Failure modes and recovery

Verdict: **Fully functional** (source-verified; WS-03 Low note). Runtime not re-probed.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recoverable? | Evidence |
|---|---|---|---|---|---|
| Out-of-stage tool | Efficacy band, not a hard block | Yes (`detail` explains) | Yes | Yes | `src/farmbench/engine/application-constraints.ts#weedToolDecision` (911-968) |
| Over-large weed, mechanical | `WEED_TOO_LARGE_FOR_MECHANICAL` | Yes | Yes | Yes, use herbicide | `application-constraints.ts` (936-944) |
| Hoe on non-row crop | `HOE_NON_ROW_CROP` | Yes | Yes | Yes, use weeder/herbicide | `application-constraints.ts` (924-934) |
| Unknown implement | `VALIDATION_ERROR` with owned implements and `enablingTool: 'get_machinery_status'` | Yes | Yes, order not created | Yes | `src/farmbench/tools/registry-work-orders.ts` (1035-1053) |
| Insufficient cash | Work-order/finance gate | Yes | Yes | Yes | `src/farmbench/engine/agronomy.ts#weedCompletionCharges` (807-813) posts only when the order completes; cash gate in the work-order path |
| Blocked label | Label gate codes | Yes | Yes | Yes | `src/farmbench/engine/application-constraints.ts#LABEL_RATE_EXCEEDED`; `crop-operations.ts` (1088-1090) |
| Duplicate application | `DUPLICATE_SPRAY` | Yes | Yes | Yes | `application-constraints.ts#DUPLICATE_SPRAY`; charge dedupe `agronomy.ts` (784-786) |

## Trace

Rejections happen before the seedbank mutation or are pure decisions returned to the caller; the completion charge is deduped by ledger tag. No failure path was found that corrupts the seedbank (it is always clamped and re-validated by the invariant).

## Findings

### WS-03 - "Escaped" growth saturates fast without weeding (Low)

- Severity: Low (calibration note). Evidence class: source-verified.
- Where: `src/farmbench/engine/agronomy.ts` (1453-1461); `src/farmbench/engine/observe-alerts.ts` (2272).
- Why: any standing crop without a weed pass in 21 days counts as escaped at 0.06/day, so the seedbank reaches 1.0 from the 0.15 default in about 15 days; the alert only appears at the medium stage. A season without weeding is therefore saturated long before harvest, which is intentional pressure but makes the early-season window the only meaningful control window.
- Fix: none required for correctness; if the intent is a slower build-up, scale growth by the observed weed pressure rather than a boolean.
- Positive regression: a weeded field stays near its opening seedbank across a season.
- Negative regression: an unweeded field clamps at 1.0 and never exceeds it.

## Regression scenarios

- Positive: each rejection leaves the field seedbank and ledger unchanged.
- Negative: a rejected hoe order can be retried as a weeder and succeeds.
