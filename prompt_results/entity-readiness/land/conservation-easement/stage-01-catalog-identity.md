# Stage 1 - Catalog identity

The easement row in `LAND_ENTERPRISES` must load with its annual rate, duty day and term from state authority.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Enterprise row exists | Pass | source-verified | `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES.conservation_easement:63-72`: 6,500c/acre, `restrictsCropping: true`, `gov_payments`, duty day 120, payment day 30 |
| Schema exposes the row to the agent | Pass | source-verified | `#publishedLandEnterpriseBands:85-107` publishes rate, clawback share, duty day and payment day; `get_land_enterprise_status` returns it (`src/farmbench/tools/registry/land-enterprises.ts:124-139`) |
| Kind validation | Pass | source-verified | `#isLandEnterpriseId:116-118`; tool rejects an unknown kind with `UNKNOWN_PRODUCT` (`registry/land-enterprises.ts:33-43`) |
| Duty day is state-driven | Pass | source-verified | `#firstDutyDueDay:168-171` and the enrollment duty at `:220-227` |
| Term is state-driven | Pass | source-verified | `expiresYearIndex: clock.yearIndex` (`:219`) - a one-year term |
| Payment day is honoured | **Fail** | source-verified | `paymentDueDay` is only stored/copy-published (`:71`, `:80`, `:104`, `:139`, `:218`); no payment pass reads it. Payment posts at enrollment instead (`:229-246`) |

## Full trace

- **Public tool:** `enroll_land_enterprise`, `get_land_enterprise_status` (`src/farmbench/tools/registry/land-enterprises.ts:19-139`).
- **Handler:** enroll invoke at `registry/land-enterprises.ts:29-61`; status at `:133-137`.
- **Mutation:** enrollment record and field flags (`land-enterprises.ts:210-295`).
- **Night caller:** `src/farmbench/engine/events.ts:1237` calls `advanceLandEnterpriseNight`.
- **Observation:** `landEnterpriseStatusView` (`land-enterprises.ts:697-724`) inside the observation (`src/farmbench/engine/observe.ts:550`, `634`).
- **Ledger effect:** payment at enrollment, `gov_payments` credit / `cash` debit (`land-enterprises.ts:229-246`).
- **Source symbols:** `LAND_ENTERPRISES`, `publishedLandEnterpriseBands`, `isLandEnterpriseId`.
- **Evidence class:** source-verified.

## Analysis

The row is real and the tool publishes it with the rate, duty and clawback terms. The one dishonest field is `paymentDueDay`: it is advertised as the day the annual amount posts, but nothing pays on it. The payment is booked immediately at enrollment, so the published schedule and the ledger disagree.

## Stage findings

- **CE-03 (Medium):** `paymentDueDay` is dead metadata; the payment is immediate and prorated.
