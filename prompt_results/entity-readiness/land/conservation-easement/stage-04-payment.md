# Stage 4 - Payment

The annual amount must post once on the documented day from persisted acres and rate, never from a caller label.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Amount is state-derived | Pass | source-verified | `src/farmbench/engine/land-enterprises.ts:204-207`: `acres * rate * remainingDays / 365` from the persisted field/profile |
| Caller cannot set the rate | Pass | source-verified | The tool reads only `fieldId`, `kind` and `acres` (`src/farmbench/tools/registry/land-enterprises.ts:31-50`) |
| Posts once per enrollment | Pass | source-verified | `postLedgerEntry(..., \`land-payment:${enrollment.id}\`)` (`land-enterprises.ts:229-246`) |
| Posts on the documented day | **Fail** | source-verified | Payment posts inside the enrollment call; `paymentDueDay: 30` is never read by a Night pass (`land-enterprises.ts:71`, `:218`; only `advanceLandEnterpriseNight` for expiry/duty at `src/farmbench/engine/events.ts:1237`) |
| Amount is the full annual figure | **No by design** | source-verified | Prorated to the remaining year (`:204-206`), so a day-200 enrollment pays ~45% |
| NAV reconciles without double counting | **Fail** | source-verified | Cash already includes the payment (`:239-243`, `:270-273`), yet `#landEnterpriseNavCents:729-745` adds the same `annualPaymentCents` as a NAV bucket (`src/farmbench/engine/scoring.ts:856`, `979`, `1029`) |

## Full trace

- **Public tool:** `enroll_land_enterprise`.
- **Handler:** `src/farmbench/tools/registry/land-enterprises.ts:29-61`.
- **Mutation:** cash up and `gov_payments` credited (`land-enterprises.ts:229-246`, `270-273`).
- **Night caller:** none for payment; only expiry and duty breach (`events.ts:1237`).
- **Observation:** `annualPaymentCents`, `paymentDueDay` in the status view (`land-enterprises.ts:697-724`).
- **Ledger effect:** `cash` debit / `gov_payments` credit.
- **Source symbols:** `enrollLandEnterprise`, `landEnterpriseNavBucket`, `landEnterpriseNavCents`.
- **Evidence class:** source-verified.

## Analysis

The amount is computed from state, not from a caller label, and the once-key is scoped to the enrollment id. But the payment is not paid on its published day - it is paid up front and prorated - and the same cents are then counted again as a NAV receivable while the cash balance already holds them. The published `paymentDueDay` makes the double count look intentional: the model seems to want a deferred receipt, but the ledger books it immediately.

## Stage findings

- **CE-02 (High):** NAV double counts the annual payment.
- **CE-03 (Medium):** the documented payment day is never honoured.
