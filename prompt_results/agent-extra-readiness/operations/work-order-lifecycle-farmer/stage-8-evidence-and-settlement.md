# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the lifecycle holds, or is it
cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Order views + diagnostics |
| Reachable | Yes | Scheduler runs each tick |
| Executed | Yes (source) | Transitions in scheduler/night |
| Effective | Yes | Table enforced |
| Observable | Yes | status, queued/unfinished ids |
| Settled | Yes | Persisted orders |
| Repeatable | Yes | Deterministic |

## Trace

- Diagnostics: `workOrderDiagnostics` (`src/farmbench/runner/phase-advance.ts:96-105`).
- Views: `observe-views.ts:3189` filters non-terminal orders.
- Transition enforcement: see [stage-4](stage-4-legal-transitions.md).
- Harness-fault seam: see [stage-7](stage-7-completion.md) and F03-1.
- Evidence class: source-verified; runtime **not re-probed**.

## Verdict

Partial. The lifecycle is observable and persisted, but the sub-100% completion fault would
appear in a year's evidence as a harness error rather than an agent mistake. No fixed-seed run
was executed to count transitions.
