# 1. Orientation

**Question:** does a price-observation tool expose the seeded price path and current evening close before any sale is attempted?

## Verdict

**Works.** Five published read tools expose the quote, the seasonal profile, provenance, buyer terms and per-lot enabling tools before a sale. The full seeded path is observable as history and as a profile, not as a future forecast (by design).

## Live tools (source-verified)

| Tool | File / symbol | What it returns |
|---|---|---|
| `get_market_prices` | `src/farmbench/tools/registry/observe.ts:961` | `state.market`: `pricesCents`, `priceProfiles` (incl. `preHarvestPeakDay`/`harvestPeakDay`), `priceProvenance`, `basePricesCents`, `lastClose`, `closeHistory` |
| `get_market_offers` | `src/farmbench/tools/registry/observe.ts:1832` | spot quote per crop, `forwardPriceCents`, buyer channels, delivery slots |
| `get_market_channels` | `src/farmbench/tools/registry/quotes.ts:282` | catalog channels with premium, capacity, standing, certification gate and `enablingTool` |
| `get_spot_quote` | `src/farmbench/tools/registry/quotes.ts:110` | authoritative per-lot quote (engine chain) with `enablingTool: 'sell_spot'` |
| `get_observation` | `src/farmbench/engine/observe.ts:324` → `buildObservation` | `sales.saleableLots` (net quote, quote age, `enablingTool`), `opportunities`, `marketReport` |

The registry includes all five: `observeToolEntries` (`registry.ts:135`), `quotesToolEntries` (`registry.ts:170`), `marketsToolEntries` (`registry.ts:171`), `marketChannelsToolEntries` (`registry.ts:173`).

## Fixed-seed probe (`--seed 1`)

Ad-hoc dispatcher probe `createRun({ seed: '1' })` + `createSession` + `invokeTool`:

```json
{
  "toolsPublished": {
    "get_market_prices": true,
    "get_market_offers": true,
    "get_spot_quote": true,
    "sell_spot": true,
    "get_observation": true
  },
  "get_market_prices": {
    "code": "OK",
    "keys": ["pricesCents", "priceProfiles", "priceProvenance", "basePricesCents"],
    "corn": 460,
    "lastClose": null,
    "priceProvenanceCorn": {
      "sourceId": "catalog:corn#provenance.economics",
      "sourceLabel": "Catalog crop economics",
      "confidence": "low",
      "citation": "catalog/data/crops/corn.json#provenance.economics"
    },
    "profileCorn": { "basePriceCents": 460, "preHarvestPeakDay": 150, "harvestPeakDay": 225 }
  },
  "get_market_offers": {
    "code": "OK",
    "forwardOffersSample": [{
      "crop": "corn", "unit": "bu", "spotPriceCents": 460, "forwardPriceCents": 481,
      "buyers": ["spot_elevator", "coop_contract"],
      "deliverySlotsByBuyer": { "spot_elevator": ["morning", "afternoon"], "coop_contract": ["morning"] }
    }]
  },
  "get_observation": { "code": "OK", "salesKeys": ["saleableLots", "gradeDiscountLadder", "assetSales", "elevator"] }
}
```

`get_spot_quote` for a synthetic corn lot at day 1 evening returned `priceCentsPerUnit: 460`, `gradeAdjustedMarketPriceCents: 460`, `source: "lot-value"` and `enablingTool: "sell_spot"`.

## Caveats

- `lastClose` is `null` until the first evening phase completes: the close is struck at the evening→night transition, not at the start of the evening. This is correct per `lat.md/events-markets.md#Markets and prices` ("Closing happens only on the evening phase").
- `get_market_prices` returns the whole `MarketState` (including a `closeHistory` capped at 3,650 entries, `MARKET_CLOSE_HISTORY_LIMIT`) with no crop filter or pagination, and omits `readOnly: true` unlike its peers. See finding F7.

## Evidence class

`runtime-probed` (seed 1 orientation probe) + `source-verified` (tool definitions and registry wiring).
