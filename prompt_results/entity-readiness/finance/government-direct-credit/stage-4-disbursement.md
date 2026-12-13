# Stage 4 - Disbursement

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## Trace

1. `request_credit` approves -> `disbursementAbsolute = today + lagDays`; the horizon guard
   refuses anything past day 365 of the current year with `LEAD_TIME_EXCEEDS_HORIZON`
   (before any fee).
2. It computes `scheduledIdBase = uniqueId(CRD-<year>-<day>-<sequence>, scheduled)`, with the
   sequence persisted in `credit_request_seq`; the rate is stored under
   `credit_<scheduledId>_rateBps` and an optional pending pledge under
   `credit_<scheduledId>_pledge`.
3. It appends one scheduled item of kind `credit_disbursement` with `amountCents` and
   `productId`.
4. At the due day, `finance/lending-night.ts` calls
   `finance.ts#settleDueCreditDisbursements`, which for each due item:
   - issues one term loan `CREDIT-<product>-<scheduledId>` with the stored rate and the
     per-product term (`issueTermLoan` posts `cash` debit / `term_loan` credit once);
   - converts a pending pledge into a real pledge;
   - clears the `credit_<id>_*` funds and removes the scheduled item;
   - appends `CREDIT_DISBURSED`.
5. Re-entry is impossible for the same item because it is removed; a second application needs
   a new id and creates a new loan.

## Finding

The scheduled `amountCents` for `government_guaranteed` is the inflated
`amount + guaranteedCents` (GOV-06), so the disbursed principal (and the term-loan balance)
is 1.9x the requested amount and can exceed the guaranteed product's intent while still
sitting under the commercial max.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Lag and horizon guard | `request_credit` 379-409 | source-verified |
| Unique id from persisted sequence | `request_credit` 432-445 | source-verified |
| One posting/debt record at settlement | `finance.ts#settleDueCreditDisbursements` | source-verified |
| Guaranteed amount is inflated | `request_credit` 428-431 | source-verified |

## Verdict

Partially functional: exactly one disbursement posts per scheduled item, but the guaranteed amount is wrong.
