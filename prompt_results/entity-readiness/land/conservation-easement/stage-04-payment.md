# Stage 4: Payment

| Element | Symbol (file:line) | Evidence |
|---|---|---|
| Amount | `land-enterprises.ts:205-207` `round(acres * annualPaymentCentsPerAcre)` from persisted acres and the profile rate | source-verified |
| Ledger posting | `:229-246` credit `gov_payments`, debit `cash`, ref `land-payment:${enrollment.id}` | source-verified |
| Cash update | `:270-273` `cashCents = accountBalanceCents(ledger,'cash')` | source-verified |
| Payment day stored | `:218` `paymentDueDay: profile.paymentDueDay` | source-verified |
| Payment day read | **none** — `paymentDueDay` has no reader in `src` (grep) | source-verified |
| NAV bucket | `:684-700` `landEnterpriseNavBucket` (annual value of active enrollments) | source-verified |
| NAV consumption | `scoring.ts:616,660,698,748` | source-verified |
| Double-count guard | `scoring.ts:107,698,748` bucket is audited but **excluded from assets** (already in cash) | source-verified |

The amount is fully state-derived (persisted acres × published rate), never a
caller label, and posts exactly once at enrollment (the idempotent ref and the
duplicate guard prevent a second posting).

Drift (F-01): the published `paymentDueDay` (30) is stored but never read; the
payment is booked synchronously at enrollment. `paymentAuthority: 'enrollment'`
in the bands suggests this is intended, but the day field is then dead metadata.

NAV does **not** double count: `landEnterpriseReceivable` is computed and audited
but deliberately excluded from total assets because the payment is already in
cash (`scoring.ts:107`).

Stage 4 verdict: **fully functional** (payment-day metadata is a Low issue).
