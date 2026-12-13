# Stage 7 - Settlement ticket

Trace the cash or receivable posting and the herd-state mutation when the cull
leaves the farm.

## What works

- `sellLivestock` posts to cash: debit `cash` for `netRevenueCents`, credit
  `livestock_sales`, plus book-value derecognition and mortality write-off
  entries (`src/farmbench/tools/livestock/registry-livestock.ts:2960-2982`), then
  re-derives `finance.cashCents` (`:2983-2995`).
- Herd state mutates: head is removed with status `sold`, a sale movement is
  appended, and transport mortality is removed with a death movement
  (`registry-livestock.ts:2925-2980`).
- Reputation is recorded: `recordSaleReputation(..., 'livestock_buyer',
  netRevenueCents)` (`:2985-2995`).
- `cull_livestock` similarly posts cash through its local `recordSale`
  (`src/farmbench/tools/registry/animal-care.ts:267-287`) and derecognizes book
  value.
- There is no receivable: both are immediate cash sales.

## What is broken or missing

- **No settlement receipt id.** The response has the price, gross revenue,
  commission and net revenue (`registry-livestock.ts:2996-3035`) but no ledger
  entry id or ticket number, so reconciliation must search by memo.
- **The posted net can be zero while animals leave.** `ledgerEntries` is empty
  when `netRevenueCents === 0` except for book-value entries
  (`:2960-2982`), and the herd is still removed; no notice is emitted.
- **Two cull outlets post through different code** (`recordSale` vs
  `postLedgerEntry`), so their memos/accounts could drift.
- **Welfare violation and disposal care task** are recorded on transport
  mortality (`:2972-2985`) but the agent gets no notice.

## How to fix

1. Return the ledger entry id(s) and a ticket id.
2. Emit a notice for a zero-proceeds sale and refuse it by default.
3. Share one settlement helper between both cull outlets.
4. Emit a welfare-violation notice with the transport issues.
