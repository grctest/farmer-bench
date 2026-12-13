# Stage 3 - Payment: is the verified credit amount posted to cash/receivables?

## Intended

`ecosystemCreditPaymentCents` should price verified credits, and a sale should post cash.

## Source

- `ecosystemCreditPaymentCents` (`ecosystem-markets.ts:762-770`) = `round(credits * program.credit_price_cents)`; it throws on negative/non-finite credits and takes no caller price.
- Manual sale `settle_ecosystem_credits` (`advanced-systems.ts:2134-2220`): requires `status === 'verified'`, refuses `note === 'credits settled'`, prices from the program, posts `cash` debit / `other_income` credit, and marks `note: 'credits settled'`.
- Auto sale on expiry: `expireEcosystemRecordsForState` (`ecosystem-markets.ts:667-759`) posts the same pair from `settlementQuoteCents`; `advanceFinancialLifecycles` (`financial-lifecycle.ts:257-300`) posts from `ecosystemCreditPaymentCents(program, creditsIssued)`.

## Assessment

Works: the payment is real cash/other income, engine-priced, with no caller price input on the tool. One mismatch: the manual tool stamps only the `note`, while the docs (`lat.md/marketing-channels.md:69`) say settlement stamps typed year/day fields alongside the note (F5, low). The `note` still dedupes every path.

Runtime: not re-probed.
