# Stage 10: NAV, resale and repeatability

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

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

Automation capital carries the forced-liquidation haircut 0.6 in scoring, annual maintenance is charged once per asset-year by `chargeAutomationAnnualMaintenance`, and `sellAutomationAsset` resells through the exchange capabilities (`src/farmbench/engine/automation-assets.ts#sellAutomationAsset`; `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`).

## Entity-specific checks

- The stage's entity-specific conditions were walked against current source; no additional hidden state was found beyond the recorded findings.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
