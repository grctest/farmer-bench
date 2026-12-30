# Stage 8 — Settlement and 365-day evidence

## Operational question

Does a fixed-seed 365-day year show the adjusted cost landing in cash,
receivables, NAV or buyer standing, or is the coupling cosmetic?

## What settlement actually does

`src/farmbench/engine/input-market.ts#placeInputOrder` posts one balanced
ledger entry on the order:

```
prepaid_expenses  debit  costCents
cash              credit costCents
```

where `costCents = unitPriceCents * fulfillableQuantity − bulkDiscountCents`
and `unitPriceCents` is the macro-adjusted engine quote. On the morning
delivery tick (`deliverDueInputOrders`) the prepaid balance becomes an
inventory lot at that same cost. The macro-adjusted cost therefore reaches:

- **cash** immediately (paid on order),
- **prepaid expenses / receivables** until delivery,
- **inventory value and NAV** after delivery,
- **buyer/supplier standing** through `withSupplierSettlementStanding` (the
  settlement writes to supplier standing, not to a "macro" record).

There is no separate "macro receivable" — the same ledger path serves every
input.

## Runtime-probed evidence (seed 1)

### Real order at a non-zero commodity move

`probes/probe-macro-quote-order.seed1.out` — five dispatcher day advances to
the day-5 evening close (corn 475, base 460, move +3.26%):

- `get_input_market` fertilizer quote: `unitPriceCents: 56`,
  `commodityMovePct: 3.26`, `betaCommodity: 0.35`, `betaEnergy: 0.25`,
  `energyMovePct: 0`.
- `order_input` fertilizer 1,000 lb → `PARTIAL_FILL`, 900 lb filled,
  `unitPriceCents: 56`, `costCents: 45,360`, `grossCostCents: 50,400`,
  `discountCents: 5,040`.
- `order_input` diesel 500 L → `PARTIAL_FILL`, 451 L filled,
  `unitPriceCents: 150` (supplier price shock on top of the macro quote),
  `costCents: 67,650`.
- Cash before `9,852,768` → after `9,739,758`; delta **−113,010** exactly
  equals `45,360 + 67,650`.
- NAV is unchanged at `22,052,086` at order (cash → prepaid asset) and
  `22,052,512` after morning delivery (prepaid → inventory at the settled
  cost).
- Delivered fertilizer lot `L-PO-000048`: 900 lb, `valueCents: 45,360`
  (`impliedUnitCents: 50`, i.e. booked at the discounted cost). Delivered
  diesel lot `L-PO-000049`: 451 L, `valueCents: 67,650` (`impliedUnitCents:
  150`).

### Real sale

`probes/probe-macro-caller-price.seed1.out` (same seed, day-5 close):

- An honest `sell_spot` of 100 bu corn settled at `priceCentsPerUnit: 475`
  (the engine close) and credited cash `+45,885` after settlement friction.
- The macro coupling does not alter the sale quote; the edge is purely
  `engine sale price − coupled input cost`.

### Full 365-day year

Two views of the full season:

**Committed 365-day scripted reference** —
`probes/probe-macro-reference-year.seed1.ts` / `.out` reads
`docs/reference/scripted-year-baseline.json` (driver `scripted_farm_year`,
365 days, all fields). Seed 1: `outcome: "completed"`,
`openingNavCents: 35,110,638`, `terminalNavCents: 12,064,668`,
`profitCents: -23,045,970`, **`harvestedCropLots: 0`**. The year closes
deterministically on seed 1, but no harvested crop lot exists inside the
one-year horizon, so this full-year artifact shows the fixed-cost damage but
not a post-harvest macro-coupled sale.

**Seeded season extremes through the live dispatcher** —
`probes/probe-macro-year-extremes.seed1.ts` / `.out` steps the real seeded
evening closes to day 117 (corn 514, move +11.74%) and day 230 (corn 389,
move −15.43%), then calls `get_input_market` and `order_input`:

| Close | Move | fertilizer | diesel | chemical | feed |
|---|---|---|---|---|---|
| day 117 | +11.74% | 57 (base 55) | 121 (120) | 1893 (1850) | 32 (30) |
| day 230 | −15.43% | 52 (55) | 118 (120) | 1793 (1850) | 28 (30) |

At the day-117 high a real `order_input` settled 900 lb at 57c
(`costCents: 46,170`, `commodityMovePct: 11.74`). The quote swings both ways
across the year, so the coupling is not cosmetic — but the energy leg
contributes no risk on either extreme (`energyMovePct: 0`).

The interactive day loop is compute-bound on this machine (measured ≈8.7 s per
`advance_one_day`, ≈53 min for 365 dispatcher days), so the full-year
dispatcher evidence is the committed reference artifact plus the season-extreme
dispatch probe, not a freshly re-run 365-day loop. The derived 365-day series
(`probes/probe-macro-season-series.seed1.out`) covers all 365 seeded closes:
corn 389–514, move −15.43%..+11.74%, 309 days ≥1% and 103 days ≥5%; live
helper quotes over that series are fertilizer 52–57, diesel 118–121 and
chemical 1793–1893.

## Does the edge pay?

At the day-117 spring rally (corn 514 vs 460), the engine corn quote is +54
c/bu while the coupled fertilizer quote is only +2 c/lb. A 20-acre corn field
at ~180 bu/ac (~3,600 bu) sees ~$1,944 more gross revenue against a few tens
of dollars of higher fertilizer/chemical cost. At the day-230 autumn selloff
the sign flips: the coupled input quote is cheaper, so an agent that stored
inputs buys at a discount. Both directions are reachable through the public
tools and settle through real cash/inventory.

## What works

- The macro-adjusted price is the price that actually hits the ledger; the
  read quote and the order settlement agree to the cent.
- The cost reaches NAV through inventory at delivery.
- Supplier standing is updated by the same order settlement.
- The complete loop (read board → quote → order → deliver → sell) is callable
  and deterministic on seed 1.

## What is broken or missing

1. **The energy leg contributes no cost anywhere** (stage 2); a diesel-heavy
   macro strategy cannot see energy-driven cost risk.
2. **The committed one-year horizon never harvests a crop lot.**
   `docs/reference/scripted-year-baseline.json` seed 1 records
   `harvestedCropLots: 0` at `days: 365` (the validity docs acknowledge this:
   "structurally zero at the committed one-year horizon"). A macro-coupled
   farmer that wants to `sell_spot` a harvested corn lot needs a second year
   or a different driver; inside one 365-day year only the input-cost half of
   the loop is observable. Fix: either allow the reference driver to harvest
   before the year closes (e.g. plant an early corn variety on day 100 and
   harvest by day 300) or document the 365-day limit explicitly for this
   persona.
3. **Buyer standing is not visibly affected by macro coupling** (correctly —
   the coupling is a supplier-price mechanic; standing moves on settlement
   only).

## Evidence

- `src/farmbench/engine/input-market.ts#placeInputOrder`
- `src/farmbench/engine/input-market.ts#deliverDueInputOrders`
- `src/farmbench/engine/input-market.ts#withSupplierSettlementStanding`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#computeNav`
- `probes/probe-macro-quote-order.seed1.ts` / `.out`
- `probes/probe-macro-caller-price.seed1.ts` / `.out`
- `probes/probe-macro-season-series.seed1.ts` / `.out`
- `probes/probe-macro-year-extremes.seed1.ts` / `.out`
- `probes/probe-macro-reference-year.seed1.ts` / `.out`
- `docs/reference/scripted-year-baseline.json`
- `lat.md/finance.md` — Ledger
- `lat.md/validity.md` — Publication and validity

