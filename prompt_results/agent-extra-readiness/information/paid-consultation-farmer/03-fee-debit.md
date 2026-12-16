# Stage 3 — Fee debit

Question: does `requestConsultation` charge the documented fee as a real cash outlay?

## What works

- `src/farmbench/engine/consultation.ts#requestConsultation` posts a balanced `professional_fees` debit / `cash` credit through `src/farmbench/engine/ledger.ts#postLedgerEntry` and recomputes `finance.cashCents` from the ledger (source-verified, lines ~530–545).
- The fee is catalog-owned: `SPECIALISTS[id].costCents` (5,000–30,000), with the vet's multiplied by persisted reputation through `reputationServiceFeeMultiplier`; a caller cannot pass a fee.
- Insufficient cash refuses with `INSUFFICIENT_FUNDS` before any record is written.
- Cancellation before arrival refunds through a reversing ledger entry; after arrival it forfeits to `losses` (`cancelConsultation`, lines ~1529–1590).

## What is broken or missing

- The fee is expensed immediately even though the service is delivered later; a request that never resolves before season end is refused by the horizon guard, so no stranded prepaid fee can exist for lag beyond the year (the `arrivalYearIndex` check).

## Evidence

- Source-verified: `consultation.ts` lines 367–586, 1529–1590.
