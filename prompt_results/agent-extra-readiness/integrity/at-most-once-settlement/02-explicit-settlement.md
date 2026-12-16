# Stage 2 — Explicit settlement

Question: does the explicit settlement tool pay once and write `note: 'credits settled'`?

## What works

- `settle_ecosystem_credits` (advanced-systems.ts lines 2206–2290) refuses an unknown record, a non-verified record (`NOT_VERIFIED`), an already settled record (`ALREADY_SETTLED` via `ecosystemCreditsSettled`) and an existing once-key (`hasLedgerOnceKey`). It computes the programme price with `ecosystemSettlementCents`, posts cash/other_income with once-key `ecosystemSettlementOnceKey(record)` = `ecosystem:<id>`, and writes `ecosystemSettlementMarker` (note plus typed fields) into the record (source-verified).
- `finance.cashCents` is re-derived from the ledger with `accountBalanceCents`.

## What is broken or missing

- The settled record keeps `status: 'verified'`; only the marker distinguishes it. That is fine while the marker is persisted, but the guard depends on it (F1).

## Evidence

- Source-verified: `advanced-systems.ts` lines 2206–2290; `ecosystem-markets.ts` lines 398–425.
