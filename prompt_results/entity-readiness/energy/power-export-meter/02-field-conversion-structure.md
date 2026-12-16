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

- `creditPowerExportMeter` is called by `settleEnergyContracts` with the metered share; a caller cannot supply kWh or share through the tool, and the same kWh cannot be credited twice.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
