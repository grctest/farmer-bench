# 07 — Settlement ticket

**Question.** Trace the cash or receivable posting and the herd-state mutation when the cull leaves the farm.

**Answer.** The `manage_livestock action:sell` path posts one balanced ledger entry — debit `cash`, credit `livestock` for removed book value, margin to `livestock_sales` — mutates head and value, appends a sale movement, and bumps buyer standing. There is no receipt/ticket id, and the duplicate `cull_livestock` path uses a second, different posting helper.

## What works

- **Settlement posting.** `sellLivestock` calls `livestockSaleBookValueEntries(saleRemoval.valueRemovedCents, { proceedsCents: netRevenueCents, proceedsAccountId: 'cash', writeOffCents: mortalityRemoval?.valueRemovedCents ?? 0 })` (`src/farmbench/engine/livestock-value.ts#livestockSaleBookValueEntries`), then `postLedgerEntry(state.ledger, state.clock, 'Sell <n> <species>', entries)`.
  - Debit `cash` = `netRevenueCents`
  - Credit `livestock` = removed book value
  - Credit/debit `livestock_sales` = margin (or loss)
  - `finance.cashCents` re-read from the ledger (`accountBalanceCents(ledger, 'cash')`)
- **Herd mutation.** `removeHeadAndValue(herd, head, { status: 'sold', animalIds? })` reduces `head` and `valueCents` proportionally (all-or-nothing at `head: 0`), then `appendHerdMovement(..., { kind: 'sale', head, yearIndex, day, premisesId, note: 'live-animal sale' })`.
  - seed-1 probe: after selling 5 of 5 dairy cows → `herd.head: 0`, `herd.valueCents: 0`, movement `{ id: 'MV-H-D1-1', kind: 'sale', head: 5, yearIndex: 0, day: 1, premisesId: 'PREM-H-D1', note: 'live-animal sale' }`.
- **Transport mortality** is booked as a `death` movement and a separate write-off leg (`writeOffCents`) when `mortalityHead > 0`.
- **Reputation.** `recordSaleReputation(state, 'livestock_buyer', netRevenueCents)` moves standing: seed-1 probe went from `score: 50` to `score: 54`, `priceMultiplier: 1 → 1.004`.
- **Ledger integrity.** `assertLedgerBalanced` passes after the sale (seed-1 probe).
- **No receivable is created** — correct for a no-counterparty sale: `proceedsAccountId` is fixed to `'cash'` in `sellLivestock`.

## What is broken or missing

- **No settlement ticket / receipt id on the cull sale (`F-12`, low).** Unlike `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` and `buildSettlementTicket`, the live-head sale posts a bare ledger memo (`Sell 5 dairy_cow`) and no replay key. Re-issuing the same `invokeTool` call is only bounded by the dispatcher's idempotency key, not a persisted settlement row; there is no settlement-ticket readback for the agent.
- **`cull_livestock` uses a different settlement helper (`F-01`).** `src/farmbench/tools/registry/animal-care.ts#recordSale` builds its own entries (debit `cash`, credit `livestock`, margin → `livestock_sales`) instead of `livestockSaleBookValueEntries`. It happens to balance, but it is a second authority that can drift from the shared helper (e.g. it has no write-off leg and never calls `recordSaleReputation`).
- `sellLivestock` does not append genetics `culled` records; `cull_livestock` does (`F-09`).
- `herd.valueCents` after a full removal leaves a zero-head row when the herd has a `poultryCycle` (observed in `removeHead`), but not for a dairy cow; this is consistent with `lat.md/livestock.md`.

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **works** (balanced cash settlement and herd mutation); two-bookkeeping-authority defect remains.
