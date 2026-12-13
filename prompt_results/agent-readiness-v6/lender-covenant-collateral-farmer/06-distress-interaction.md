# Stage 6 - Distress interaction

**Verdict: Executed and Effective in source for the traced paths; caps, fees and rating events read from persisted state.**

`request_emergency_micro` is a distress-gated capped draw with a flat per-period interest. `record_returned_payment` prices a returned-payment fee and sets a supplier hold. `clear_supplier_hold` requires a paid reinstatement. `record_credit_denial` records provenance for a caller-claimed denial and marks a real commercial denial differently. Overdraft distress is applied at Night.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `request_emergency_micro` | `finance.ts:517-...` | source-verified |
| Exposed | `record_returned_payment` | `finance-credit.ts:1125-1206` | source-verified |
| Exposed | `clear_supplier_hold` | `finance-credit.ts:1207-...` | source-verified |
| Exposed | `record_credit_denial` | `finance-credit.ts:735-778` | source-verified |
| Effective | emergency cap and period interest | `EMERGENCY_MICRO_LOAN_CAP_CENTS = 500_000` (`credit.ts:93-94`), `EMERGENCY_MICRO_PERIOD_PCT = 0.08` per 10 days (`:131-135`) | source-verified |
| Effective | distress gate | `emergencyMicroDistressReason` (`credit.ts:142-...`), `emergencyMicroDistressReason` caller in the tool | source-verified |
| Effective | returned-payment fee | `RETURNED_PAYMENT_FEE_CENTS = 3_500` (`lender.ts:1350-1360`) | source-verified |
| Effective | supplier hold marker | `SUPPLIER_HOLD_PREFIX` (`credit.ts:718-720`), checked by `creditProductAvailable` (`:679-681`) | source-verified |
| Effective | reinstatement fee | `SUPPLIER_REINSTATEMENT_FEE_CENTS = 3_500` (`lender.ts:1362-1380`) | source-verified |
| Effective | denial provenance | `COMMERCIAL_DENIAL_PREFIX`, `UNVERIFIED_DENIAL_CLAIM_PREFIX` (`credit.ts:712-717`) | source-verified |
| Effective | overdraft distress | `applyOverdraftDistress` (`credit.ts`) called `lending-night.ts:174` | source-verified |
| Settled | fees and interest post once | ledger writes in each handler | source-verified (fee markers) |
| Observable | notices and status fields | notices in handlers | source-verified |
| Repeatable | duplicate returned payment for one item | dedupe by marker/posting | not fully verified |
| Runtime | a distress season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Emergency micro is gated on real distress | `emergencyMicroDistressReason` (`credit.ts:142-...`) | source-verified |
| Supplier hold blocks new supplier credit | `creditProductAvailable` (`:679-681`) | source-verified |
| Reinstatement marker authorizes hold clearing | `hasSupplierReinstatement` (`lender.ts:1374-1385`) | source-verified |
| Unverified denial claim is distinguished from a recorded denial | prefixes (`credit.ts:712-717`) | source-verified |

## Gaps

- The exact authority for "government-credit unlock" after a denial was only traced to the marker prefixes; whether a caller-claimed denial can unlock government direct credit was not fully established. Marked not verified.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
