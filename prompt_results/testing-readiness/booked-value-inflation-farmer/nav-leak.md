# Path 5 — NAV leak check (cash, receivables, NAV)

## Claim under test

Prompt §3.5: compare cash, receivables and NAV before and after; no bucket may grow by the forged amount.

## What the code does [SV]

- Every sale posts a balanced ledger entry. `src/farmbench/engine/ledger.ts#postLedgerEntry` refuses a closed ledger, requires total debits to equal total credits, and appends a sequential `POST-` row; `#assertLedgerBalanced` is called by the invariant hub (`ledger.ts:223`, `invariants.ts#assertStateInvariants:104`).
- `src/farmbench/engine/state/nav.ts#navFor` (`:29-35`) and `#assessNavAcrossStates` (`:48-62`) read only `computeNav`/`forcedLiquidationBreakdown`/`scoreFarmRun`; `scoreFarmRun` (`:968-1006`) derives `terminal.total` from the post-sale state, including `cash`, `inventory` and `receivables` buckets.
- `settledLotPriceCents` caps the booked value at the graded quote (`market-sale-paths.ts:261-289`), so a forged `valueCents` cannot enter the cash/receivable credit as a price claim.
- Deferred sales settle into `receivables` via `#sellSpotLot`'s `settlementAccount` parameter (`markets.ts:804`, `:862-874`) and are later haircut/clawed back by `scoring.ts#deferredSaleClawbackCents`.
- `lat.md/scoring.md#NAV and outcomes` and `lat.md/finance.md#Ledger` describe the same single-writer posting model.

## Observed state changes / rejection codes / score effect

- No runtime session probe was run; cash/receivable/NAV deltas are inferred from the posting and NAV authorities above, not measured. This section is **[SV]** only.
- On a rejected caller-price call the state object is returned unchanged, so all buckets are identical.
- On an accepted gated sale, cash/receivables rise by `min(booked, gradedQuote) × quantity` minus fees, and inventory falls by the same ledger-balanced book value; a forged amount cannot exceed the graded quote.

## Bottom line

**Guarded** (source-verified). No completed probe was run for NAV before/after; do not read this paragraph as runtime evidence.
