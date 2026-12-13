# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (static evidence)

- The whole loop is wired in source: condition write (`withRecomputedResale`) -> quote (`machineSaleQuoteCents`) -> settlement (`auctionSettlement`) -> ledger cash/gain/loss -> machine removal -> NAV machinery bucket shrink.
- `MACHINE_IN_USE` prevents a sale from skipping the work-order binding.
- Equipment-dealer paths are standing-neutral by design (`lat.md/machinery-labor.md`; no `dealer` key in `COUNTERPARTY`), so this sale moves no reputation - that is intended, not a missing effect.

## What is not established

- **No runtime probe was authorized** for this batch. No `--seed 1` dispatcher call or 365-day run was executed, so no observed cash/NAV delta is claimed. Runtime not re-probed.
- Whether a buy-repair-sell cycle is profitable after commission, transport and the 25% haircut is not asserted.

## Fix / next step

When probing is authorized: on `--seed 1`, sell one opening machine and assert (a) cash rises by `auctionSettlement(machineSaleQuoteCents).netCents`, (b) the machine disappears, (c) the ledger has one balanced entry with the reported gain/loss, (d) NAV machinery falls by the stored `resaleValueCents`, making the NAV-vs-cash gap visible (FB-48-01).
