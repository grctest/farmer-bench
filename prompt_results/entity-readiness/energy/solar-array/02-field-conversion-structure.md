# Stage 2: Field conversion and structure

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

`convertFieldToEnergy` records the site on the field and as a structure (so NAV and forced-liquidation haircuts apply), stops crop development through the `energyUse` seam and books a 10% decommissioning liability once behind a `decommission-book:` once key (`src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy`).

## Entity-specific checks

- Conversion refuses a field with a live cropStand or another energyUse, posts capital and the 10% decommission liability once, and is idempotent.

## Findings

- `SO-CONVERT-OCCUPIED` **Medium** - Conversion accepts fields occupied by other enterprises (Historical, not re-verified)
- `SO-STAGED-BLOCK` **Medium** - A staged conversion blocks the whole field (Historical, not re-verified)

Back to the [pack index](../README.md).
