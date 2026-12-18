# Stage 3 — Price helper: `finishedGoodPriceCentsPerKg`

## What the docs promise

`lat.md/marketing-channels.md` § *Direct channels* says a channel price is the market quote handed
to `settledLotPriceCents`, and `lat.md/crop-operations.md` § *Value-added processing* says finished
goods are priced from the line register with caller prices ignored.

## What the code does

`src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg` (`:206-214`):

```
if (!productId.startsWith('processed_')) return undefined;
const kind = productId.slice('processed_'.length);
return isProcessingLineId(kind) ? PROCESSING_LINES[kind].salePriceCentsPerKg : undefined;
```

It is a pure lookup over the same frozen table. Its live callers:

| Caller | What it does with the price |
|---|---|
| `src/farmbench/tools/registry/markets.ts#sellFinishedGoodLot` (`:169`) | authoritative settlement price for `sell_product` (`:251-267`) |
| `src/farmbench/tools/registry/market-channels.ts` `sell_direct` (`:515`) | base channel price before premium/standing (`:1151-1157`, `:1192-1196`) |
| `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (`:1280`) | saleable-lot `basePriceCentsPerUnit` |
| `src/farmbench/engine/observe-alerts.ts#valueAddedObservation` (`:2393`) | `registerPriceCentsPerKg` / `estimatedRevenueCents` |
| `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` (`:245-246`) | `salePriceCentsPerKg` / `expectedRevenueCents` |
| `src/farmbench/tools/input-schema-fallbacks.ts` | price-key filtering is indirect (`FINISHED_GOOD_PRICE_ARGS`), not a price read |

The probe shows the returned values: `processed_cheese → 8500`, `processed_butter → 9500`, and the
in-date `sell_product` settled exactly `13.2 kg × 8,500 = 112,200c`.

## What works

- The helper is not advisory: it is the settlement price for the `sell_product` finished-good
  branch and the base quote for `sell_direct`.
- Unknown `processed_*` kinds return `undefined`, so a lot cannot borrow another line's price.
- Caller-supplied `priceCentsPerKg`/`price`/`unitPriceCents` never enter the helper's call chain.

## What is broken or missing for an AI agent

1. **`sell_direct` does not settle from this price.** The direct path passes `valueCents` into
   `settledLotPriceCents` (`market-channels.ts:1204-1222`), and that helper returns
   `min(book value per unit, grade-adjusted market price)` when a lot value is present
   (`market-sale-paths.ts:681-708`). The probe's finished cheese books 110,400c for 13.2 kg
   (8,363.6c/kg), so a 22%-premium `direct_csa` sale is capped at 8,364c/kg — below the 8,500c the
   plain `sell_product` outlet pays. The "premium" channel is economically inferior for every
   non-flower finished good.
2. **No catalog provenance.** The value is not in the product catalog (`processed_*` rows are
   explicitly absent, per the comment at `value-added-processing.ts:51-54`), nor in the provisional
   or source register, so an agent cannot tell whether 8,500 is a measured price or a guess.
3. The same price is shown in the sales slice as `netQuoteCentsPerUnit` even when the actual spot
   quote is zero, which reads as an executable quote when it is not ([01-orientation.md](01-orientation.md)).

## Fixes

- In `sell_direct`, pass `bookValueIsCostBasisOnly: true` for finished goods (as the spot path does
  for engine-quoted lots), or cap against the register rather than the booked cost.
- Register each finished product in the catalog/provisional register with a source and band.
- In the sales slice, quote `finishedGoodPriceCentsPerKg` with `enablingTool: 'sell_product'`
  instead of reusing the spot fields.
