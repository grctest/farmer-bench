# Stage 4 - Price multiplier

Does `supplyShockPriceMultiplier` re-quote the affected input, and does it apply
only to inputs rather than output commodities?

**Verdict: Partially functional.** Input re-quote is real and live; the
output-commodity leg does not exist.

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| Multiplier | product of active matching records, floored at 1 | `src/farmbench/engine/supply-shocks.ts:112-123` |
| Match predicate | category or affected category, optional product id | `supply-shocks.ts:126-139`, `:190-198` |
| Input purchase applies it | `shockQuotedCents = base * priceMultiplier` | `src/farmbench/engine/input-market.ts:751-758` |
| Quote tool applies it | same formula | `src/farmbench/tools/registry/market-input-quote.ts:85-92` |
| Fuel/machinery applies it | diesel price multiplier | `src/farmbench/engine/machinery.ts:1341-1346` |
| Sale price effect | explicitly none | `src/farmbench/engine/market-rhythm.ts:210-246` (`salePriceEffect:'none'`, `context:'input-cost'`) |
| Catalog scope | only fuel/fertilizer/parts/grid/bridge/broadband | `data/supply-shocks/shocks.json:3-106` |
| Category union | no crop/output member | `src/farmbench/engine/state/advanced-systems-state.ts:329-339` |
| Spot sale path | does not consult supply shocks | `src/farmbench/engine/markets.ts:763-814` |

## Trace

At purchase time `placeInputOrder` resolves active shocks for the product
category, multiplies the base price, then applies macro coupling and supplier
standing before posting prepaid/cash. The same multiplier is exposed by
`get_input_market`, and diesel burned in machinery is priced with it. The spot
sale quote (`spotQuoteForLot`) reads only market state, grade and counterparty -
never the shock records.

## What works

- Input quote increases stack across records and are floored at 1 (never a
  negative/discount price).
- Applies to real purchases and to the read tool, consistently.

## What is broken

- The named seam is real: the shock catalog and category union are input-only, so
  no output-commodity shock ever re-quotes a sale. The agent's shock edge is
  purely cost avoidance, not sale timing. This is the central economic limit of
  this persona.

## Fix

If output shocks are intended, add a `commodity`/`output` category to
`SupplyShockRecordState['category']`, catalog entries for crops, and apply
`supplyShockPriceMultiplier` to the market close in `spotQuoteForLot`. If not
intended, state "input-cost only" in `lat.md/events-markets.md`.

## Evidence class

source-verified.
