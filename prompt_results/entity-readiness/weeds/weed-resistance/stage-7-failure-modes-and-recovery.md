# Stage 7 - Failure modes and recovery

Verdict: **Fully functional** (source-verified). Runtime not re-probed.

## Evidence matrix

| Failure | Rejection | Specific? | Non-destructive? | Recoverable? | Evidence |
|---|---|---|---|---|---|
| Out-of-stage tool | Efficacy band, no hard rejection | Yes | Yes | Yes | `src/farmbench/engine/application-constraints.ts#weedToolDecision` (911-968) |
| Over-large weed, mechanical | `WEED_TOO_LARGE_FOR_MECHANICAL` | Yes | Yes | Yes, herbicide | `application-constraints.ts` (936-944) |
| Hoe on non-row crop | `HOE_NON_ROW_CROP` | Yes | Yes | Yes | `application-constraints.ts` (924-934) |
| Unknown implement | `VALIDATION_ERROR` with `ownedImplements` and `enablingTool` | Yes | Yes | Yes | `src/farmbench/tools/registry-work-orders.ts` (1035-1053) |
| Insufficient cash | Finance/work-order gate | Yes | Yes | Yes | `agronomy.ts#weedCompletionCharges` (807-813) |
| Blocked label | `LABEL_RATE_EXCEEDED` | Yes | Yes | Yes | `application-constraints.ts#LABEL_RATE_EXCEEDED` |
| Duplicate application | `DUPLICATE_SPRAY` | Yes | Yes | Yes | `application-constraints.ts#DUPLICATE_SPRAY`; charge dedupe `agronomy.ts` (784-786) |
| Resistance limit | `RESISTANCE_LIMIT` at 0.9 | Yes | Yes | Yes, rotate mode or mechanical pass | `field-work-resistance.ts` (24, 260-262) |

## Trace

Each rejection is a decision value returned before the mutation, or a gate on the work order that leaves state unchanged. Resistance has a documented release valve (rotation resets the streak, mechanical passes relieve the factor), so the hard block is recoverable.

## Findings

None.

## Regression scenarios

- Positive: `RESISTANCE_LIMIT` -> no spray order completed; a mechanical pass lowers the factor and a rotated chemistry is accepted.
- Negative: a rejection never posts a ledger entry.
