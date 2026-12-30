# Ledger reconciliation

## Scope

Confirm cash and `other_income` move exactly once for the record.

## Implementation

All three settlement paths post the same double-entry shape:

- Debit `cash` by `paymentCents`
- Credit `other_income` by `paymentCents`

Each posting carries `onceKey = ecosystemSettlementOnceKey(record)` from `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementOnceKey`. After posting, each path recomputes `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`.

Sources:

- explicit: `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool`
- Night lifecycle: `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`
- Night compliance: `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState`

## Probe reconciliation

### Explicit path

- Before: `finance.cashCents` 8,397,704; ledger cash 8,397,704; `other_income` 0; posting count 38.
- After explicit settle: `finance.cashCents` 9,564,104; ledger cash 9,564,104; `other_income` 1,166,400; posting count 39.
- `cash` delta = `other_income` delta = `1,166,400`.
- `accountBalanceCents(ledger, 'cash')` equals `finance.cashCents` after every step.
- `assertLedgerBalanced` passed before and after.

### Auto path (forced expiry)

- Before: `finance.cashCents` 8,397,704; ledger cash 8,397,704; `other_income` 0; posting count 38.
- After `expireEcosystemRecordsForState`: `finance.cashCents` 9,564,104; ledger cash 9,564,104; `other_income` 1,166,400; posting count 39.
- After `advanceFinancialLifecycles`: identical (0 added).
- Cash delta = `other_income` delta = `1,166,400`.

### Both paths combined

- Explicit first, then forced expiry Night passes: additional cash delta 0; `other_income` delta 0; settlement posting count 1; balanced.
- Auto first, then explicit: additional cash delta 0; explicit returned `NOT_VERIFIED`; balanced.

## Related registry fee

`enroll_ecosystem_market` charged a one-time registry fee of `10,000` cents (`professional_fees` debit / `cash` credit) at enrollment. That is a real cash outflow separate from the credit payment; the net cash effect of the enrollment + settlement pair is `1,166,400 - 10,000 = 1,156,400` before other operating costs.

## Residual risk

- The settlement posting is guarded by both `ecosystemCreditsSettled` and the once key; no duplicate posting was observed in any path order.
- `ecosystemSettlementOnceKey` includes `record.id` (F5); public enrollment guards prevent duplicate records for one field-year, so the ledger side is safe through the public API.
- `scoring.ts#defaultEcosystemCreditsCents` fallback ignores typed markers (F6); canonical NAV path is correct.

## Status

- Evidence class: `runtime-probed` + `source-verified`
- Outcome: **cash and `other_income` move once; ledger stays balanced**
