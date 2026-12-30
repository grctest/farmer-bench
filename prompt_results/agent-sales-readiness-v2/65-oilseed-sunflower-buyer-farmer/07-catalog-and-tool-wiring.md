# Stage 7 — Catalog and tool wiring

Are the `sunflower` crop record, oilseed handling profile and any ornamental
`sunflower_flowers` product actually loaded and routed, or is the bunch channel
only a hypothetical label?

## Probe

```sh
bun run prompt_results/agent-sales-readiness-v2/65-oilseed-sunflower-buyer-farmer/probes/probe-oilseed-sunflower.seed1.ts 1
```

Fixed seed: `1` (direction stable on `2`).
Observed ledger delta: 0 c (catalog/dispatcher reads are read-only).

## Observed and source-verified

- `src/farmbench/catalog/data/crops/sunflower.json`: `base_price = 25 c/lb`,
  `yield_ceiling = 2200 lb/ac`, `nitrogen_reference_lb_ac = 50`.
- `src/farmbench/catalog/data/crops/sunflower_flowers.json`: `category:
  "flowers"`, `yield_ceiling = 5400 bunch/ac`, `base_price = 900 c/bunch`,
  3 cut windows.
- `src/farmbench/catalog/data/grain-handling.json`: sunflower profile is
  `handling_class: "oilseed"`, `test_weight_lb_per_bu: {min:28, max:32}`
  (midpoint 30); `sunflower_flowers` is `handling_class: "ornamental"`, no
  test weight.
- `src/farmbench/catalog/data/markets/markets.json`:
  - `oil_crush`: `crop_ids: ["sunflower"]`, `unit_by_crop.sunflower: "lb"`,
    `capacity_unit: "lb"`, `price_premium_pct: 4`, `daily_capacity_units:
    500000`, `channel_type: "direct"`.
  - `florist_direct` and `flower_cull`: `crop_ids: ["cut_flowers",
    "sunflower_flowers"]`, `capacity_unit: "bunch"`.
  - `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `food_hub`
    also include `sunflower`; the sunflower entries declare `lb` where a
    per-crop override exists.
- `marketChannelsToolEntries` (market-channels.ts) routes `sell_direct` and
  `get_market_channels` (quotes.ts) reads the same catalog.
- Live caller scan (non-test `src/farmbench/`):
  `RMA_CROP_PROFILES` 22 uses; `oilseedLbPerBushel` 19;
  `applyCropWorkOrderCompletion` 12; `DEFAULT_PRICE_PROFILES` 11;
  `settledLotPriceCents` 32; `qualityAdjustedPriceCents` 7;
  `directSalePriceCents` 6; `directCapacityRemaining` 11;
  `IGNORED_SALE_PRICE_ARGS` 12; `buildObservation` 24;
  `channelSaleUnit` 7; `directSalesCounterKey` 5.
- **Dead helper:** `flowerLotMassPathRefusal`
  (`src/farmbench/engine/flower-enterprise.ts:64`) has zero callers in `src/`
  and zero in `tests/`.

## Verdict

**Works** — the crop record, oilseed handling profile and both channels load
and route; the bunch channel is not hypothetical. The wiring has three defects:

- **HIGH (F1):** `get_market_channels` reads the un-suffixed capacity counter
  (`quotes.ts:323`) while `sell_direct` writes a day-scoped key
  (`market-channels.ts:1001`), so the channel readout never reflects sales.
- **MEDIUM (F6):** `flowerLotMassPathRefusal` is dead.
- **LOW (F7):** there is no `oil_crush` regression test anywhere in `tests/`.

## Source symbols inspected

- `src/farmbench/catalog/data/crops/sunflower.json`
- `src/farmbench/catalog/data/crops/sunflower_flowers.json`
- `src/farmbench/catalog/data/grain-handling.json`
- `src/farmbench/catalog/data/markets/markets.json`
- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES`, `#BASE_PRICES_CENTS`,
  `#MARKET_PRICE_UNITS`
- `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES`
- `src/farmbench/engine/crop-quality.ts#oilseedLbPerBushel`
- `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`,
  `#qualityAdjustedPriceCents`
- `src/farmbench/engine/direct-channels.ts#directSalePriceCents`,
  `#directCapacityRemaining`, `#channelSaleUnit`
- `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`
- `src/farmbench/tools/registry/quotes.ts#get_market_channels`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/flower-enterprise.ts#flowerLotMassPathRefusal` (dead)
