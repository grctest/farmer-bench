# Stage 7 - Sale settlement

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` (1889), `#realisticResaleValueCents` (558), `src/farmbench/tools/registry/machinery.ts` sell path (1343, 1515-1531).

## What works

- The direct machine sale quotes through `machineSaleQuoteCents`, which applies condition once, then hours/age, then the published 25% used-equipment haircut - one authority for NAV and the sale.
- Caller price arguments are not read: the sale handler uses the engine quote and echoes ignored keys (`IGNORED_STRUCTURE_PRICE_ARGS` is the structure sibling; the machinery sale reports `settlementBasis: 'auctionSettlement'`).
- The sale is refused with `MACHINE_IN_USE` when the machine is bound to a live work order (`machinery.ts:1343`, `:1515`).

## What is broken

No functional defect. The quote uses calendar age while NAV writes use the hours proxy (stage 5), so a freshly repaired idle machine can show NAV above its own sale quote.

## Fix

Share one `asOf` basis as in stage 5.
