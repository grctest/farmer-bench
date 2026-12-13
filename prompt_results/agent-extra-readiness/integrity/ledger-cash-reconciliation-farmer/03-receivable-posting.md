# Stage 3 - Receivable posting

Does a deferred payment post a receivable without disturbing cash, then settle into cash?

## What works

- A deferred-pay forward delivery sells the lot into `receivables` instead of cash (`marketing-contracts.ts:1262-1272`), and `sellSpotLot` leaves `cashCents` unchanged when `settlementAccount === 'receivables'` (`markets.ts:1049-1050`), matching the journal (no cash leg).
- Settlement moves `receivables` to `cash`: `marketing-contracts.ts:853-889` posts `cash debit paidCents`, optional `marketing debit haircut`, and `receivables credit receivableCents`, then reads `cashCents` back from the ledger (`:889-894`).
- Processing receivables settle the same way: `settleDueProcessing` (`market-system.ts:1137-1195`) posts `cash debit / receivables credit` and sets `finance.cashCents = accountBalanceCents(ledger,'cash')`.
- Both paths are driven by tick systems and are therefore validated by the hub at Night close (`facade.ts:333-339`, `tick.ts:116-118`).

## What is missing / doc nuance

- `L-04`: the deferred-pay settlement is gated on `postingClock.phase === 'evening'` (`marketing-contracts.ts:840-841`), not the Night finance chain that `lat.md/finance-night.md` describes. Cash reconciliation is unaffected (the code reads the ledger back), but the persona expectation "settle it into cash at Night" does not match the implemented phase.
- Receivables have no dedicated invariant reconciling the `receivables` account against outstanding contract `receivableCents` / scheduled processing amounts. A corrupted contract record could claim a receivable that the ledger does not hold, or vice versa; only the aggregate account is balance-checked (`invariants.ts:1137-1175`). This is the same class as `L-01` (accounts are not reconciled to source records).

## Verdict

Functional for cash reconciliation; phase and receivable-record reconciliation are documentation/coverage gaps.
