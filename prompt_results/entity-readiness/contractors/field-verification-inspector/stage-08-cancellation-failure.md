# Stage 8 - Cancellation, penalties and failure modes

Verdict: **Partially functional.** Rejections are specific and non-destructive, but the rework completion path does not exist.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Unknown work order / field / zone are specific | `UNKNOWN_WORK_ORDER`, `UNKNOWN_FIELD`, `ZONE_NOT_FOUND` in the handler | source-verified |
| Incomplete prior work is refused | `WORK_ORDER_NOT_COMPLETE` | source-verified |
| Out-of-service machine is refused | `MACHINE_OUT_OF_SERVICE` | source-verified |
| No operator is refused with an enabling tool | `NO_OPERATOR` (`enablingTool: 'manage_workforce'`) | source-verified |
| Exhausted operator is refused | `OPERATOR_EXHAUSTED` | source-verified |
| Invalid check kind lists valid kinds | `VALIDATION_ERROR` with `validCheckKinds` | source-verified |
| ISSUE_FOUND has a priced follow-up | reseed order, drift record, ration correction, spoilage dock, calibration fix | source-verified |
| A failed path cannot mint the credit | `auditReady` requires all PASS | source-verified |
| No rework-completion writer | VER-02 | source-verified |

## Trace

Bad input -> specific refusal with original state. Bad work -> ISSUE_FOUND -> downstream pricing + notice -> stored record.

## Notes

- Refusals return the original state, so nothing is half-mutated.
- The missing rework writer is the failure-mode gap: the follow-up order exists but its completion is not tied back to the issue.
