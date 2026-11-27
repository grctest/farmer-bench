# Stage 7 — Settlement ticket

The cash posting and herd-state mutation must be real and reconcilable. On `sellLivestock` they are: the v1 NAV double-count is fixed and the ticket carries a book-value removal field.

## What works

- `netRevenueCents` is derived from engine price, shrink, commission and transport multiplier (`src/farmbench/tools/livestock/registry-livestock.ts:1442,1477-1488`) and posted as a balanced `cash` debit / `livestock_sales` credit when positive (`:1492-1511`); `finance.cashCents` is recomputed from the ledger (`:1536-1540`). [[lat.md/finance#Ledger]]
- Book value is removed correctly: `unitValue = round(herd.valueCents / max(1,herd.head))`, `valueRemoved = min(herd.valueCents, unitValue × head)`, `valueCents: max(0, herd.valueCents − valueRemoved)` (`:1514-1519`), and `herdValueRemovedCents` is echoed (`:1560`).
- `recordSaleReputation` is called with `'livestock_buyer'` and net revenue (`:1533`), and a sale movement is appended (`:1521-1531`). [[lat.md/community-welfare#Counterparty reputation]]
- The alternative `cull_livestock` outlet uses `removeHead` (`src/farmbench/tools/registry/animal-care.ts:723`) and `recordSale` (`:789-794`), which also post cash — but it makes no reputation call.

## What is broken or missing for an AI agent

- Ticket fields are route-dependent: `sellLivestock` reports `herdValueRemovedCents`, `cullClassSource`, `ignoredArgs` and `rejectedCullArgs`; `cull_livestock` reports `payoutCents`, `remainingHead` and `ignoredArgs` but no book-value removal or reputation effect.
- `valueRemoved` uses herd-average unit value, so an individual animal's actual book value (when individual detail is enabled) is approximated; the ticket does not disclose that approximation.
- Reputation movement is not decomposed into a welfare finding (stage 5), so the agent cannot attribute a standing change to price vs conduct.

## How to fix

- Unify both outlets through one settlement ticket helper that reports book value removed, reputation delta, class/price source and welfare finding; use individual book values when detail is enabled.

## Evidence

- `src/farmbench/tools/livestock/registry-livestock.ts:1442,1477-1540,1560-1570`; `src/farmbench/tools/registry/animal-care.ts:723,789-812`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`. [[lat.md/finance#Ledger]]
- Probe availability: `--seed 1` blocked by EIO; no cash delta was measured here.
