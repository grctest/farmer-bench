# Stage 4 - Two paths

- Status: **works** (no double pay), with a price-authority divergence.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: manual path `advanced-systems.ts:2240-2266`; auto path `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` (723-807), called from `src/farmbench/engine/compliance.ts:321`; shared `#ecosystemSettlementOnceKey` (418), `#ecosystemSettlementMarker` (398), `#ecosystemCreditsSettled` (364).

## What works

Both paths:

- guard on the same marker (`ecosystemCreditsSettled`) and the same ledger once key (`ecosystem:<recordId>`);
- write the same marker, so whichever runs first locks the other out;
- post the same account pair (cash / other_income).

A credit therefore cannot be paid twice, and a record cannot be left unpaid by both paths: the Night sweep settles any verified record that expires unsettled.

## What is broken

They price differently: the manual tool uses the **current** programme price (`ecosystemSettlementCents(record, program)`), while the Night sweep uses the **quote fixed at verification** (`ecosystemSettlementCents(record)` = `record.settlementQuoteCents`). If the catalog price moves after verification, the same credits pay different amounts depending on which path settles them.

## Fix

Use one authority - either always the recorded quote, or always the current programme price - and document it.
