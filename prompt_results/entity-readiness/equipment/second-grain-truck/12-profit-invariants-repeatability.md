# Stage 12: Profit, invariants and repeatability

**Stage verdict: Not verifiable** - evidence class **source-verified** (no runtime probe was performed in this audit).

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

The economic claim is a with/without comparison: extra bushels delivered before the window closes versus doubled distance fuel, wear, maintenance and the purchase price. That comparison is arithmetic, not evidence of profitability, because no run was executed.

## Entity-specific checks

- Shared bottlenecks (elevator receiving band, bin capacity, dryer 500 bu/h) bound the benefit before the second truck does.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
