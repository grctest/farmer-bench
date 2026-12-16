# Stage 9: Failure modes and recovery

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

Grid down, lien-blocked export, duplicate conversion, insufficient funds for retirement and invalid capacity each return specific codes and leave state non-destructively unchanged (`src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES`).

## Entity-specific checks

- The stage's entity-specific conditions were walked against current source; no additional hidden state was found beyond the recorded findings.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
