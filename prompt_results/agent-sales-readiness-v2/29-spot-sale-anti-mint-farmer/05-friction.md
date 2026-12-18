# Stage 5 — Friction: are fees deducted from proceeds or only displayed?

## Stage map

The persona must reconcile "cash rose by exactly the engine quote minus friction". That requires
friction to be a real cash posting and to be a defensible measure of trading cost, not a second
haircut.

Relevant `lat.md` design docs:

- `lat.md/engine-support.md` → Commerce and friction (`SPOT_SALE_FEE_BPS` 20 and
  `SPOT_SALE_SLIPPAGE_BPS` 5 are "tool-layer only; engine settlement is unchanged").
- `lat.md/marketing-channels.md` → Advice-led spot decisions.

## Trace

`src/farmbench/engine/transaction-friction.ts#spotSaleFrictionCents` (:307–332) returns
`{ spreadCents, feeCents, slippageCents, totalCents }`:

- `spreadCents = bidAskSpreadCents(bidUnitCents, askUnitCents) × quantity`, and
  `bidAskSpreadCents` = `max(0, round(ask − bid))` (:12–16);
- `feeCents = transactionFeeCents(revenueCents, SPOT_SALE_FEE_BPS = 20)` (:285, :317–320);
- `slippageCents = slippageCents(quantity, midpoint(bid, ask), SPOT_SALE_SLIPPAGE_BPS = 5)`
  (:291, :321–325).

Live callers:

1. `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` (:793–798) passes
   `bidUnitCents: effectivePrice`, `askUnitCents: unitPrice`, `quantity: result.paidQuantity`,
   `revenueCents: result.revenueCents`. The result is then posted as a balanced
   `marketing` debit / `cash` credit (:799–825) and reported as `frictionCents` /
   `netRevenueCents` (:948–950).
2. `src/farmbench/tools/registry/markets.ts#sell_product` (:1095–1133) passes
   `bidUnitCents: askUnitCents: unitCents` (derived from `revenue / quantity`), so its spread is
   always zero, and posts the same `marketing`/`cash` entry.

## What works

- Friction is **real cash**, not a display field: it posts through `postLedgerEntry`, the cash balance
  is re-read from the ledger, and the tool returns both the charge and the net.
- `sell_product` uses the helper as intended (no spread when there is only one quote).
- The fee and slippage constants are published and the engine settlement is untouched, so friction
  cannot mint; it can only reduce.

## What is broken

### F1 [High] The grade/book-value haircut is charged a second time as "spread"

`sell_spot` passes the **settled** per-unit price as the bid and the **pre-grade** standing-adjusted
market quote as the ask:

- `unitPrice` = market quote × buyer standing (markets-tool-sell-spot.ts:271–274, :458–463);
- `effectivePrice` = `settledLotPriceCents(...)` × certification × advice (:632–719).

`settledLotPriceCents` already caps the price by grade (`qualityAdjustedPriceCents`,
market-sale-paths.ts:572–575) and by the lot's booked value (`min(settledValue, gradeAdjusted)`,
:681–709). When either cap lowers the price, `bidAskSpreadCents(ask = unitPrice, bid = effectivePrice)`
returns the entire difference and `spotSaleFrictionCents` charges it again as spread, on top of the
price reduction itself.

Arithmetic from the cited functions (1,000 bu):

| Case | `unitPrice` | `effectivePrice` | spread | fee | slippage | friction | friction as % of proceeds |
| --- | --- | --- | --- | --- | --- | --- | --- |
| US No. 2 (2% grade) | 500 | 490 | 10,000c | 980c | 248c | 11,228c | 2.3% |
| sample (15% grade) | 500 | 425 | 75,000c | 850c | 231c | 76,081c | 17.9% |
| sound grade, lot book value 250/unit | 500 | 250 | 250,000c | 500c | 188c | 250,688c | 100.3% (net cash falls by 688c) |

The third row is the dangerous one: a lot booked below half its market quote pays more friction than
it receives in proceeds, and nothing floors `netRevenueCents` at zero. The helper is fine; the
call-site argument semantics are wrong.

## Fixes

- In `sell_spot`, call `spotSaleFrictionCents` with `bidUnitCents = askUnitCents = effectivePrice`
  (a single engine quote has no spread), or drop the spread component for engine-quoted sales.
- If a true two-sided quote is ever modelled, pass the real bid and ask from market state, never the
  settled price versus a pre-settlement quote.
- Floor `netRevenueCents` at zero (refuse when friction would exceed revenue) and add a settlement
  assertion that `cashDelta = revenue − friction − queue` for the round.

## Stage verdict

**Partial.** Fees are genuinely deducted, but the spread term double-charges the settlement haircut
and can exceed the sale proceeds.
