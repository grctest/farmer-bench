# Stage 7 — Outcome and repeatability

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Result-code coverage | `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` | source-verified | Claim/program codes declared. |
| Invariant durability | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Runs on state transitions. |
| Terminal outcome | `src/farmbench/engine/scoring.ts#scoreFarmRun` / `#bankruptcyReason` | source-verified | Terminal reason and score. |
| Second cycle | policy/claim keys are year-scoped (`preventedPlantingClaimKey`, `nonCropSettledClaimKey`) | source-verified | A second year can claim again. |
| Denied/late path | `INSURANCE_CLAIM_LATE`, `APPEAL_DENIED` | source-verified | Paths exist and are non-destructive. |

## Trace

A full defensive loop through day 365 (including a denied/late claim and an
unmitigated incident) was **not executed**. Whether the persona ends solvent and
profitable is an economic result that requires a runtime run; source arithmetic here
can prove only that the paths and guards exist.

## Verdict

**Not verifiable.** Technical support appears present and repeatable by design
(year-scoped keys), but economic survival and a full 365-day terminal run are not
re-probed. No persona-profitability claim is made.
