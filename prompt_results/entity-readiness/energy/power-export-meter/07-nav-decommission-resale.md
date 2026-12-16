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

- `get_power_status` publishes metered kWh, export share, price, receivable, settlement due day, last export day and enabling tool.

## Findings

- `PE-NAV-RECEIVABLE` **Medium** - The export receivable is not priced into NAV (Historical, not re-verified)
- `PE-NO-PROMPT` **Medium** - No settlement prompt or deadline for metered export (Historical, not re-verified)

Back to the [pack index](../README.md).
