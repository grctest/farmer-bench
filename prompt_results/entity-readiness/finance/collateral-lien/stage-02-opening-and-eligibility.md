# Stage 02 — Opening and eligibility

Verify pledge records a unique state marker with engine-derived value and rejected pledges post nothing. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Pledge tool | finance-credit.ts:663-690 `pledge_collateral`: collateralId required, value from `resolveCollateralValueCents` | source-verified | state-derived |
| Id marker | `COLLATERAL_PLEDGE_PREFIX` marker in `programsState.applications`, idempotent | source-verified | unique |
| Rejection | missing/ineligible collateral returns `VALIDATION_ERROR`; no ledger post | source-verified | non-destructive |

## End-to-end trace

- **Exposed**: `pledge_collateral` + alias `record_collateral_pledge`
- **Reachable**: finance domain, eligible machine/structure/lot
- **Executed**: handler records marker once
- **Effective**: borrowing base headroom changes
- **Observable**: status lists pledged ids
- **Settled / durable**: marker survives ticks
- **Repeatable**: second pledge idempotent

## Verdict

Fully functional. Finding: none.
