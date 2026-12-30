# Stage 5 — Gain and costs

## Scope

Trace `parcelCapitalGainCents` and `parcelClosingCostsCents`; do they change net
cash?

## Source chain and live callers

All helpers live in `src/farmbench/engine/parcel-transfers.ts`:

| Helper | Live caller |
|---|---|
| `PARCEL_CLOSING_COST_PCT` (2) | internal to `parcelClosingCostsCents` |
| `parcelClosingCostsCents` | `leases.ts` `buy_land` (line ~1011) and `sell_land` (line ~1346); internal to `parcelCostBasisCents`, `parcelSaleNetCashCents` |
| `parcelCostBasisCents` | `leases.ts` `sell_land` (line ~1325); `observe-views.ts` (parcel rows and land lots) |
| `parcelSaleQuoteCents` | `leases.ts` `sell_land` (line ~1308); `observe-views.ts` (line ~2771) |
| `parcelSaleNetCashCents` | `leases.ts` `sell_land` (line ~1347); `observe-views.ts` (line ~2779) |
| `revaluedLandQuoteCents` | `leases.ts` `buy_land` (line ~1104) and `sell_land` (line ~1309) |
| `parcelCapitalGainCents` | `leases.ts` `sell_land` (line ~1337) |
| `parcelCapitalGainSignedCents` | `leases.ts` `sell_land` (line ~1341) |
| `parcelMinimumDownPaymentCents` | `leases.ts` `buy_land` (LTV floor) |

There are no published helpers in this file without a live caller; the
`parcelCapitalGainCents` / `parcelClosingCostsCents` seam is not advisory.

## How the numbers settle

- Buy: `buy_land` posts `land` debit of `price + closing` and `cash` credit of
  the same (or the down payment plus a `term_loan`). The parcel's
  `marketValueCents` is persisted at `revaluedLandQuoteCents(totalCents, 0)`.
- Sell: quote is `revaluedLandQuoteCents(parcelSaleQuoteCents(pricingInput), yearIndex)`;
  closing costs are `round(quote × 2%)`; `parcelSaleNetCashCents = quote − closing`
  is the cash leg (before mortgage payoff and outstanding rent).
- Gain is `max(0, quote − basis)`; a shortfall posts `losses`. Because basis
  includes the purchase closing costs, a same-year round trip shows zero capital
  gain and the 2% sale closing is the realised cost.

## Runtime evidence (seed 1)

`buy_land` → `sell_land` on `home_place_40` in year 0:

- quote 7,344,000; basis 7,344,000; gain 0; loss 0
- closing costs 146,880 (2.0% of quote)
- net cash 7,197,120 = quote − closing
- cash after purchase + sale = 10,000,000 − 7,344,000 + 7,197,120 = 9,853,120
  (−146,880 versus opening)
- `land` ledger debit 7,344,000 = credit 7,344,000 (no stranded basis)

The structure side uses a different cost model: `sell_structure` prices at the
condition-scaled resale, then `auctionSettlement` deducts a 3% commission and a
15,000c transport cost, and books the difference to `other_income` (gain) or
`losses`. That also reduces net cash as designed.

## What works

- Closing costs and gains are engine-derived and actually reduce/increase cash
  and NAV; no caller-supplied price or basis changes the outcome.
- Basis clearing on sale leaves the ledger balanced and the `land` account at
  zero.

## What is broken or missing for an AI agent

- The observation advertises the book quote and a `netCashCents` that omits the
  2% closing on the revalued price path after year 0 (Stage 1).
- No breakdown of `closingCostsCents` / `capitalGainCents` is offered before a
  sale is made; the agent must simulate them from the constants.
- Land sale closing costs (`professional_fees`) are not reflected in the
  observation's `netCashCents` once the year mark applies.

## How to fix

- Compute the observation row with `revaluedLandQuoteCents`,
  `parcelClosingCostsCents` and `parcelSaleNetCashCents` so the observation
  matches the settlement exactly; add `estimatedGainCents` and
  `estimatedClosingCostsCents` to the parcel row.

