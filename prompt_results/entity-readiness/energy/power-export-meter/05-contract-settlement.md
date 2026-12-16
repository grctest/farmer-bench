# Stage 5: Contract settlement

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

Settlement is once per site-year behind an `energy-settlement:` once key; the contracted floor prices the non-export allocation so it is monotone in generation (`src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts`).

## Entity-specific checks

- `sell_power_export` is canonical with `settle_power_export` as an alias; availability requires a metered balance and the correct phase, with `settle_energy_contracts` as the upstream enabling tool.

## Findings

- No stage-specific finding beyond the pack-wide items in findings-and-fixes.md.

Back to the [pack index](../README.md).
