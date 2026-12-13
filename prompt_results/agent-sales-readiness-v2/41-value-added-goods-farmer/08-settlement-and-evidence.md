# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show the value actually landing in cash,
receivables, NAV or buyer standing, or is the mechanic cosmetic?

Runtime status: **not re-probed** (see `07-probe.md`, `verification.md`).

## What the source shows

- Cash: `sellFinishedGoodLot` settles through `sellSpotLot` to `cash` and
  re-derives `finance.cashCents` from the ledger
  (`src/farmbench/tools/registry/markets.ts:247-270`).
- Inventory: `sellSpotLot` reduces the finished lot; processing consumes the raw
  lot and appends the finished lot (`value-added-processing.ts:870-955`).
- NAV: the finished lot is booked at cost (raw value + costs), not at the
  register price (`value-added-processing.ts:860-875`, comment `:906-914`);
  expiry posts a cash-neutral inventory/loss write-down
  (`:1040-1105`), so NAV moves down on spoilage and up only at sale.
- Receivables: none - settlement is cash.
- Buyer standing: `recordBuyerSale(state,'elevator',revenue)` on every sale
  (`markets.ts:261`) but the price does not read standing (see `04-sale-tool.md`).

## What is broken or missing

- **Realized margin is not evidenced.** The sale returns price and revenue but
  no cost basis or margin; the batch's `outputValueCents` is known at
  processing (`value-added-processing.ts:872-875`) but not returned at sale.
- **The shelf-life write-down and the sale refusal use different clocks.**
  Both use `yearIndex*365 + day`, but the write-down runs at Night and the sale
  can run earlier the same day (see `05-spoilage.md`).
- **No standing effect on the finished-good price** even though standing is
  written (one-way seam).
- **No once-key guard on the finished-good sale itself**; the lot is consumed
  by `sellSpotLot`, so a replay on the same lot id fails naturally, but there is
  no settlement id receipt.

## How to fix

1. Return `costBasisCents`, `marginCents` and a settlement id in the sale
   payload.
2. Unify expiry computation in one helper used by the gate, the nightly pass
   and disposal.
3. Feed standing into the finished-good price.
