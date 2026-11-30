# Stage 2 — Opening and eligibility — collateral and lien

Verdict: **Functional**. Pledge requires a real machine/structure/lot, records one marker and computes headroom once; a duplicate pledge does not re-credit the base. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Collateral must resolve to a real asset | source-verified | `finance-credit.ts#pledge_collateral:698-712` | present |
| Duplicate pledge idempotent | source-verified | `lender.ts#recordCollateralPledge:508-514` | present |
| No second borrowing-base credit | source-verified | funds keyed by collateral id | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `pledge_collateral` / alias `record_collateral_pledge` |
| Exact schema | canonical keys present; alias tool key set incomplete (LIEN-04) |
| Registration / availability | finance domain, M/A/E |
| Handler | `resolveCollateralValueCents` then `recordCollateralPledge` |
| Engine mutation | applications marker + collateral_value fund key |
| Scheduler/Night caller | pending-pledge settlement |
| Persisted state / invariants | pledge prefix uniqueness |
| Observation / alert | `COLLATERAL_PLEDGED` notice |
| Ledger / NAV settlement | headroom only, no cash post |
| Exact source symbols | `pledge_collateral`, `recordCollateralPledge`, `resolveCollateralValueCents` |
| Evidence class | source-verified |

## Findings raised here
LIEN-04 (schema gap on alias tool) applies to the alias path only.
