# Stage 6 - Settlement

Lens: does milk revenue settle correctly, and is the realized cost of a dump
booked once?

## What works (source-verified)

- Milk sales settle through `sell_product` / `sellLivestockProduct` at
  engine-derived prices, with the settled-lot multiplier blended over the
  sold quantity and the outlet block applied once
  (`src/farmbench/tools/livestock/registry-livestock-sales.ts` lines
  938-1006, 1155-1289, 1487-1517). Caller price and grade keys are ignored.
- The sale removes inventory book value and posts the proceeds through the
  balanced `livestockSaleBookValueEntries` ledger entry (`registry-livestock-sales.ts`
  lines 1487-1497).
- Bulk-tank capacity is enforced in litres at collect time against the
  persisted tank (`registry-livestock.ts` lines 1544-1583) and clamped in the
  herd tick (`livestock-tick.ts` lines 582-590).
- The dumped-milk entry is balanced (`losses` debit, `livestock_sales`
  credit; `livestock-tick.ts` lines 639-653).

## Gaps for an agent

- **The dump entry is a P&L gross-up, not a loss.** `losses` and
  `livestock_sales` are both income-statement accounts
  (`src/farmbench/engine/ledger.ts` lines 84-110); the pair nets to zero
  profit and neither is a NAV bucket (`scoring.ts#computeNav`). The posting
  moves no cash and no NAV - it only inflates both revenue and expense. The
  old report's claim that the dump "hits cash/NAV exactly once" is wrong. The
  real cost of a dump is the destroyed product units (forgone future sale).
- **The same event is booked by more than one authority.** The Night tank leg
  (`livestock-tick.ts` lines 627-654) and the manual night-emergency leg
  (`registry/labor.ts` lines 1777-1819) both post `Dumped bulk milk loss` with
  no shared once-key, and the latter books a flat unit unrelated to held milk
  (H1).
- **The capacity gate checks the wrong side of the draw.**
  `registry-livestock.ts` line 1567 refuses only when `usedL` already exceeds
  the tank, not when `usedL + requiredL` would; the incoming milk then
  overflows and is silently discarded by the per-herd clamp. Occupancy is also
  summed across all herds while the clamp is per herd, so several herds can
  each hold a full tank.
- **Unbound herds are uncapped and get a free working cooler**
  (`dairy-operations.ts#coolerForHerd` lines 457-480 defaults to 1.5 C/tick
  working; the capacity clamp is gated on a bound tank,
  `livestock-tick.ts` line 1674). Buying and binding a tank is optional for
  the cold chain except as a volume gate.

## Verdict

**Functional for the sale, misleading for the dump**: revenue settles from
state, but the dump loss is a net-zero gross-up and is double-booked by the
emergency path.
