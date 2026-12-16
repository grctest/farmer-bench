# Stage 6 — Receivables

**Verdict: fully functional.** FSA cash-at-payment and extended grant receivables are valued with a real haircut, settled once, and roll over by year.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_fsa_payment` exposes receivable, net payment and spot check | source-verified |
| Reachable | pass | pending balances from applications/funds | source-verified |
| Executed | pass | `fsaReceivableValuation` (`programs.ts:430`), `fsaNetPaymentCents` (`calibrated-finance.ts:315`), `grantReceiptsNight` (`transfers-night.ts:260`) | source-verified |
| Effective | pass | 5.7% sequestration; receivable haircut until due; due at `FSA_PAYMENT_DAY`; grant receipts settle at due day/year | source-verified |
| Observable | pass | gross, haircut, NAV, due year/day returned | source-verified |
| Settled/durable | pass | `settlement:grant:<id>:<year>` once-key; balanced cash/receivables posting; cash reset from ledger | source-verified |

## Trace

- Engine: `fsaReceivableValuation` (430-461), `fsaNetPaymentCents` (`calibrated-finance.ts:315`), `fsaSequestrationCents` (309).
- Night: `grantReceiptsNight` (`transfers-night.ts:260-330`), `settlementSweepsNight` (`lending-night.ts`).
- Persisted state: `scheduled` grant payments, `receivables` account, `fsa_paid:` keys.
- Ledger/NAV: receivable asset until paid, cash after; one posting per key.
- Symbols: `FSA_RECEIVABLE_HAIRCUT_PCT`, `FSA_PAID_PREFIX`.

## Notes

The haircut is applied to a real pending balance (`paymentCents - haircutCents` while not due), not merely quoted. ARC/PLC payment is posted once per crop/year via the `fsa_paid:` key, and grant receipts use a once-key.
