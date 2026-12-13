# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Functional.** Rejections are specific and non-destructive, and no path charges the fee while dropping the report.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Unsupported topic is rejected before a charge | `isAdviceTopic`; handler rejects unknown topics | source-verified |
| Duplicate request is refused | `registry/info-advice.ts:470-490` |
| Stale read is refused | `STALE_ADVICE` (`:283-300`) |
| Unknown/stale signal is refused | `adviceSaleDecision` codes |
| Insufficient cash is a specific gate | fee ledger requires cash (except a zero-cost read) | source-verified |
| Wrong phase | market read is phase `*`; sale tools have their own phases | source-verified |
| Guards leave cash and NAV intact | refusal branches return the original state | source-verified |
| No refund path | no cancel tool (MA-03) | source-verified |

## Trace

Bad request -> refusal, original state. Paid request -> staged -> delivered or expires.

## Notes

- The one unrecoverable case is paying for an unusable signal (MA-03).
