# Stage 7 - Ledger reconciliation

Confirm cash and `other_income` move exactly once for the record.

## What works

- Every ecosystem settlement posts the same balanced pair: `cash` debit and `other_income` credit for the payment amount (`advanced-systems.ts:2169-2185`, `financial-lifecycle.ts:258-281`, `ecosystem-markets.ts:697-719`).
- Cash is re-read from the ledger after posting (`accountBalanceCents(ledger,'cash')`) in the explicit tool and the Night paths, so `finance.cashCents` cannot drift from the journal on these paths (and the hub checks it anyway, `invariants.ts:1139`).
- `postLedgerEntry` validates and balances each posting and rejects a closed period (`ledger.ts:147-181`).
- The scored NAV bucket excludes settled records (`ecosystemCreditsNavCents` filters `!ecosystemCreditsSettled`, `ecosystem-markets.ts:586-596`; the fallback fold in `scoring.ts:306-316` filters the note), so the cash receipt is not counted again as an asset.

## What is missing

- `E-02` (Low): the `get_enterprise_status` per-record readout prices with `ecosystemNavCents` without the settled filter (`advanced-systems.ts:303`; `ecosystem-markets.ts:773-782` returns the payment for any `verified` record). A record settled by the explicit tool stays `verified`, so the status view still shows a positive credit value that scoring has already excluded. Display-only, but it misleads an agent deciding whether to settle.

## Exact fix

Use `ecosystemCreditsSettled(record) ? 0 : ecosystemNavCents(record, program)` in the status projection, or set `status: 'expired'` at explicit settlement.

## Verdict

Functional for the ledger; the status readout is inconsistent with the scored fold.
