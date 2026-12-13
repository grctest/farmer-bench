# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## What works (static evidence)

- Age/condition flow is live in source across the loop: wear (`applyMachineWear` -> `withRecomputedResale`) -> NAV (`collectRawSums`) -> quote (`machineSaleQuoteCents`) -> auction hammer (`auctionRealisedGrossCents` with age depreciation) -> settlement (`auctionSettlement`, gain/loss posting).
- Repair cost and value gain both derive from `fullConditionValueCents`, so a repair cannot mint NAV through a stale basis.

## What is not established

- **No runtime probe was authorized** for this batch. No `--seed 1` season measured whether a repair's NAV gain offsets its cost, or how the opening-fleet re-basing affects NAV. Runtime not re-probed.
- Profitability of repair-and-resale is not asserted.

## Fix / next step

When probing is authorized, on `--seed 1`: record NAV, repair one opening machine, and assert (a) `condition` rose, (b) `resaleValueCents` equals `realisticResaleValueCents` after the write, (c) the NAV delta is the new resale minus the old resale minus the repair cost, and (d) the sale pays `machineSaleQuoteCents` net of commission/transport. This will quantify FB-50-01.
