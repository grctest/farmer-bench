# Stage 4 - Worst time to engage and failure consequences

Verdict: **Partially functional.** A positive screen blocks the milk/lot everywhere, but the fine can be dodged and the lot has no disposal path.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Positive screen blocks sale | `lotConsumptionBlock:898-904` (`RESIDUE_HOLD_ACTIVE`) | source-verified |
| Missing lineage blocks human-consumption outlets | `:875-881` (`TRACEABILITY_INCOMPLETE`) | source-verified |
| Active withdrawal raises the draw | `WITHDRAWAL_RESIDUE_RISK` (`:192`, `:221-223`) | source-verified |
| Untraceable lots face a foreign-matter risk | `UNTRACEABLE_FOREIGN_MATTER_RISK = 0.2` (`:194`) | source-verified |
| Fine constant 30,000c | `RESIDUE_TEST_FINE_CENTS:180` | source-verified |
| Fine skipped without cash | LAB-02 | source-verified |
| Failed lot cannot be disposed | LAB-03 | source-verified |
| Caller cannot forge a negative result | `FORBIDDEN_RESULT_ARGS`; invariants validate persisted results (`invariants.ts#assertFoodSafetyState`) | source-verified |

## Trace

Treated animal -> withdrawal -> test -> positive -> lot persisted failed -> every outlet refuses -> no disposal -> permanent block.

## Notes

- The refusal is specific and non-destructive.
- The absence of a cure is the significant failure-mode gap.
