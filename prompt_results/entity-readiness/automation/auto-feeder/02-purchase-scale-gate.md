# Stage 2: Purchase and scale gate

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

`buy_automation` reaches `buyAutomationAsset`, which gates on enterprise scale via `scaleForAsset`, rejects duplicates before cash moves and posts capital to the ledger (`src/farmbench/engine/automation-assets.ts#buyAutomationAsset`). `MAX_AUTOMATION_ASSETS` caps the fleet at 20.

## Entity-specific checks

- `buyAutomationAsset` rejects `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED` and `INSUFFICIENT_FUNDS`, mints `AUTO-ASSET-<n>` and posts equipment/cash once; a failed purchase posts nothing.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
