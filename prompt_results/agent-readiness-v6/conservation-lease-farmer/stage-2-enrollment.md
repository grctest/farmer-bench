# Stage 2: Enrollment — conservation-lease farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — payment posting and guards are live; ID generation can reuse an id after termination.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Kinds and positive acres | `enrollLandEnterprise` `engine/land-enterprises.ts:139-146` (`UNKNOWN_PRODUCT`, `VALIDATION_ERROR` for acres<=0 or >field.acres) | source-verified | pass |
| Field eligibility | field lookup `:142` (`UNKNOWN_FIELD`), active duplicate guard `:151-158` | source-verified | pass |
| Record cap | `FOUNDATION_BOUNDS.maxLandEnrollments` `:148-150` | source-verified | pass |
| Immediate annual cash | `postLedgerEntry` gov_payments/other_income credit + cash debit `:189-205`, cash from ledger `:225-228` | source-verified | pass |
| Bounded ID | `LAND-${kind}-${year}-${enrollments.length+1}` `:172` | source-verified | partial: reused after terminate in same year (F3) |
| Fractional acres | `Math.round(acres*100)/100` `:175` | source-verified | pass (2dp) |
| Rejection rollback | all guards return unchanged state | source-verified | pass |

## Complete trace
- **Tool**: `enroll_land_enterprise` (operations, M/A/E), description at registry `:27-28`.
- **Dispatcher**: schema/phase/domain gates; `stringArgAny` handler reads.
- **Engine mutation**: enrollment record with one duty, field flags, ledger + notice `:229+`.
- **Night**: none at enrollment; expiry sweep at next year.
- **Invariants**: `assertLandEnterpriseState` active-id uniqueness only.
- **Finding**: F3 (Medium).
