# Stage 2 - Opening and eligibility

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Pledge tool | `pledge_collateral` (`collateralId`, `loanId`/`loan_id`) | `tools/registry/finance-credit.ts:747-858` | source-verified |
| Idempotent record | `recordCollateralPledge` returns unchanged list if present | `engine/lender.ts:640-651` | source-verified |
| Stored-lot receipt gate | stored grain without warehouse receipt -> `INELIGIBLE_COLLATERAL` | `finance-credit.ts:774-794`; `lender.ts:156-170` | source-verified |
| Value resolution | only a real machine, structure or lot | `engine/lender.ts:709-729` | source-verified |
| Caller value arg | `collateralValueCents` ignored and disclosed | `finance-credit.ts:766-773` | source-verified |
| Advance / headroom | `COLLATERAL_ADVANCE_PCT`, `pledgedCollateralHeadroomCents` | `finance-credit.ts:819-822` | source-verified |
| Alias tools | `record_collateral_pledge` -> same handler | `finance-credit.ts:1336-1346` | source-verified |

## Trace

A pledge resolves the id against real state assets, refuses stored grain without a live receipt, ignores caller-supplied value, records one marker in `programsState.applications` and returns the derived advance/headroom. No cash moves; rejection returns the original state. The idempotent record means a duplicate pledge cannot double the borrowing base.

## Stage verdict

**Fully functional** for opening. Alias schema keys are the only gap (stage 8 finding).
