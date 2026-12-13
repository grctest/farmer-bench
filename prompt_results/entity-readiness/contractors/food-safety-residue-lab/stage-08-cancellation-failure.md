# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Partially functional.** Refusals are specific and non-destructive, but cancellation is a no-op, honey clearance is self-certified and a failed lot has no disposal.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cancellation keeps a completed result | `cancel_residue_test:274-297` (`ALREADY_TESTED`, unchanged result) | source-verified |
| Cancellation cannot cancel a pending screen | there is no pending state (LAB-04) | source-verified |
| Unknown lot is specific | `UNKNOWN_LOT` (`:91`, `:278-285`) | source-verified |
| Not-residue-tested product is refused | `VALIDATION_ERROR` with reason (`:94-100`) | source-verified |
| Honey clearance requires disposal or `verified` | `clearApiaryResidueViolation:1043-1044` | source-verified |
| `verified` is caller-controlled | LAB-01 | source-verified |
| Positive result has no disposal path | LAB-03 | source-verified |
| Failed paths do not mint cash | no cash credit on refusal; fine is a debit only | source-verified |

## Trace

Bad input -> refusal, original state. Positive screen -> persisted failure + violation (+ fine if cash). Honey block -> disposal/verified (caller) -> clear.

## Notes

- The non-destructive posture is right; the missing cure and the caller-trusted clearance are the gaps.
