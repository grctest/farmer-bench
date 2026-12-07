# Stage 8 - Failure modes and recovery

## Evidence matrix

| Failure | Rejection | Source | Non-destructive |
|---|---|---|---|
| Unknown collateral | `UNKNOWN_COLLATERAL` | `finance-credit.ts:799-810` | yes |
| Stored grain without receipt | `INELIGIBLE_COLLATERAL` + `record_warehouse_receipt` | `finance-credit.ts:777-794` | yes |
| Missing id | `VALIDATION_ERROR` | `finance-credit.ts:757-763` | yes |
| Release not pledged | `NOT_PLEDGED` | `finance-credit.ts:881-887` | yes |
| Release without payoff | `PAYOFF_REQUIRED` + `pay_off_lien` | `finance-credit.ts:889-898` | yes |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` | `engine/lender.ts:815-825` | yes |
| Caller-supplied value | ignored + disclosed | `finance-credit.ts:766-773` | yes |
| Duplicate pledge | idempotent | `engine/lender.ts:640-651` | yes |
| Duplicate release | marker append gated by `hasLienRelease` | `engine/lender.ts:783-791` | yes |

## Trace

Each rejection carries a specific code and returns the original state; recovery is a documented sequence: record receipt (if stored) -> pay off lien -> release lien -> sell. No path was found that mints cash: pledges move no cash, and release only records consent.

## Gap

`whatIf` in `get_lender_status` accepts caller `rating`, `guaranteePct` and `baseRateBps` (`tools/registry/finance.ts:1326-1336`) and returns them in top-level fields (via `lenderReadoutExtras`, `finance.ts:1355-1364`). The response is marked `basis: 'hypothetical'`, but the top-level rate fields are not individually labelled, so a caller can make the readout show a better rate than the recorded one.

## Stage verdict

**Partially functional.** Recorded-path rejections are excellent; the `whatIf` echo is a misleading seam.
