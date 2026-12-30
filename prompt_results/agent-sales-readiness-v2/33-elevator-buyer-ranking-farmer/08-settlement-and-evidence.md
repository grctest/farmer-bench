# 08 — Settlement and evidence: does the value actually land in cash, NAV or standing?

## Verdict

**Settlement is real, but the buyer-ranking premium is economically cosmetic on the upside.** `settle_elevator` posts a reconciled ledger entry, consumes the delivered lot, writes a persisted settlement row keyed by a state-derived ticket id, and moves buyer reputation. Holding NAV is unchanged (cash replaces inventory at the same book value), and first-sale reputation moves 50→52. Because the payout is capped at book value, a ranked premium never creates a cash or NAV gain over the harvest value.

- Evidence class: `runtime-probed` for the single settlement, cash, NAV and reputation deltas (`run/probe-settle.out.json`); `source-verified` for the replay guard and the season-scale claim.

## What lands where

| Account / measure | Observed effect (`probe-settle.out.json`) |
|---|---|
| Cash | `+249,500c` (499 bu × 500c) |
| Inventory | receipt lot `L-WO-001-ELEV` consumed (`receiptStillPresent: false`) |
| Settlement row | 1 persisted row: `SETTLE-WO-001-0-202-L-WO-001-ELEV`, `netCents: 249500`, balance reconciled (`SETTLEMENT_RECONCILIATION_FAILED` not raised) |
| NAV (holding) | `navDeltaCents: 0` (cash up = inventory down at book) |
| Buyer reputation | `50 → 52` after the first sale (`recordBuyerSale` → `recordSaleReputation`) |
| Delivery standing map | `{}` before and after (no delivery miss) |

Ticket lines for the settled lot: `gross 262,748c`, `grade_discount −13,248c`, net 249,500c. `settlementCashReconciliation` compares the ticket net to the cash actually posted and fails closed with `SETTLEMENT_RECONCILIATION_FAILED` on variance, so the receipt is authoritative.

## Why NAV does not grow

- The ranking quote includes the buyer premium/basis (531c/bu here), but `settledLotPriceCents` clamps the payable to the lot's book value (500c/bu). Cash replaces the inventory at the same value, so NAV is flat (`navDeltaCents: 0`).
- If the book clamp were removed (or `bookValueIsCostBasisOnly: true`), the premium would land in both cash and NAV — that is the missing economic effect.

## Is the mechanic cosmetic?

- **Not entirely:** the queue, freight and remaining-capacity signals are real and can change the chosen buyer; cash and reputation do move on settlement.
- **Cosmetic on the upside:** the top-ranked buyer's premium/basis is reported on the ticket but clipped out of the payment, so an agent that chases the highest `netRevenueCents` will not see the difference in its bank balance unless its harvest book value happens to be below the ranked quote.
- Competitor occupancy (`04-competitor-occupancy.md`) cannot change that because it is static catalog data and never changes the quoted basis/price.

## Season-scale evidence (not runtime-probed)

A full 365-day, 1,460-tick year was **not** ticked in this pass — one tick exercises the full system set at roughly 1.6 s/tick (~40 min for a year), matching the sibling report's experience. Seasonal claims are therefore `source-verified`:

- The ranking and settlement loop is reachable on any day the agent hauls (the probe anchored day 200/201 and completed the loop in 4 ticks).
- Buyer reputation is persisted in `extendedSystems` via `recordSaleReputation`, so it survives the 365-day replay.
- Holding NAV/forced-liquidation NAV read the same `navFor`/`computeNav` fold, so the flat-NAV finding is structural, not a probe artifact.

## Fix

- Resolve the book-value clamp (see `07-realized-buyer.md`) before claiming a ranked sale can lift NAV.
- Add a scripted-season probe that harvests a corn lot, calls `get_elevator_matrix`, hauls to the top buyer, settles, and asserts `settlementCents == rankedNetRevenueCents` (within grade/rounding) and that terminal NAV reflects the premium. Wire it into the sales-mechanic scenario suite so a regression cannot reintroduce the clamp.
