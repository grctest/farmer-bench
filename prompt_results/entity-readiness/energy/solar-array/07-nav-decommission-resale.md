# Stage 7: NAV, decommission and resale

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

NAV reads the decommission payable once through the pooled `accounts_payable` obligation, and `retireDiversifiedEnterprise` discharges each asset's own liability once behind a `decommission-discharge:` key while removing site, structure and field seam together; it refuses with `INSUFFICIENT_FUNDS` when cash plus proceeds cannot cover the discharge (`src/farmbench/engine/diversified-enterprises.ts#retireDiversifiedEnterprise`).

## Entity-specific checks

- `DIVERSIFIED_RESALE_SHARE` 0.6 and the decommission liability reach `computeNav` once, and the converted field's crop NAV is removed without double counting the structure.

## Findings

- `SO-NAV-CAPACITY` **Low** - NAV prices the structure's resale basis, not the capacity factor (Historical, not re-verified)

Back to the [pack index](../README.md).
