# Stage 4 — Published price

## Objective

Does `finishedGoodPriceCentsPerKg` have live callers and set the price the
finished-good sale settles from, rather than a caller mark?

## Evidence

**Evidence class:** `source-verified` + `runtime-probed`.

Probe command (seed 1):

```sh
bun prompt_results/agent-sales-readiness-v2/61-flower-bouquet-value-added-farmer/probes/flower-probe.ts
```

Live caller chain for a finished bouquet:

1. `sell_product` (`src/farmbench/tools/registry/markets.ts`, line 1387) tests
   `finishedGoodPriceCentsPerKg(product) !== undefined` and routes to
   the private `sellFinishedGoodLot`.
2. `sellFinishedGoodLot` (line 170) reads `registerPriceCentsPerKg =
   finishedGoodPriceCentsPerKg(product)` (line 185) and applies
   `qualityAdjustedPriceCents(registerPriceCentsPerKg, grade)` for flower goods
   (line 223).
3. The price is handed to `sellSpotLot(..., priceIsStateDerived = true,
   authoritativePriceCentsPerUnit = priceCentsPerKg)` (line 292), so the
   register price is the authoritative engine quote and not a caller mark.

Observed settlement: `sell_product` returned `priceCentsPerKg: 4200`,
`revenueCents: 280426` for 66.768 kg; the same 4,200 c/kg appears in
`get_observation.valueAdded.finishedLots[].registerPriceCentsPerKg`,
`get_value_added_status`, and the alert-free `sales.saleableLots` quote path
(`observe-views.ts` line 1637).

Other live callers of `finishedGoodPriceCentsPerKg`:
`src/farmbench/tools/registry/market-channels.ts` (line 548, `sell_direct`),
`src/farmbench/tools/registry/value-added-processing.ts` (line 259
`get_value_added_status`), `src/farmbench/engine/observe-alerts.ts` (line 2758
observation), `src/farmbench/engine/observe-views.ts` (line 1637 sales slice).

`settledLotPriceCents` in `market-sale-paths.ts` (line 645) treats a
`processed_*` lot's book value as a cost basis only
(`bookValueIsCostBasisOnly`), so the register quote is the payable price and a
low book value cannot cap it.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Runtime probe: seed 1 (seed 2 identical)
- Outcome: **works** — `finishedGoodPriceCentsPerKg` has live sale, observation
  and readout callers and sets the settled cash price.

