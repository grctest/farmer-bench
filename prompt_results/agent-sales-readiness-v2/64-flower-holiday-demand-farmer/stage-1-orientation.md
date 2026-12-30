# Stage 1 — Orientation

**Question:** does a price-observation tool expose the seeded price path, current
evening close and the holiday pulse days before any sale is attempted?

**Outcome:** `works` with readout gaps (`runtime-probed` + `source-verified`).

## Probe command and seed

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
```

Fixed seed: `1` (secondary direction check `2`). Probe block: `s1-observation`
and `close-history`. Ledger delta: **0** (read-only tool; `state` unchanged).

## Observed result (seed 1)

`get_market_prices` on the opening state returns:

```json
{
  "pricesCents": { "cut_flowers": 650, "...": "..." },
  "priceProfiles": {
    "cut_flowers": { "basePriceCents": 650, "preHarvestPeakDay": 45, "harvestPeakDay": 250, "unit": "bunch" }
  },
  "priceProvenance": {
    "cut_flowers": {
      "sourceId": "catalog:cut_flowers#provenance.economics",
      "confidence": "low",
      "citation": "catalog/data/crops/cut_flowers.json#provenance.economics"
    }
  }
}
```

- Opening `closeHistory` is absent. After stepping and `recordMarketClose`
  three evening closes, the same tool returns `closeHistory` with 3 rows and
  the last row carries the full `pricesCents` map, including `cut_flowers: 680`.
  So the realized evening close is observable; the seeded forward path is not
  (there is no forecast helper).
- The profile publishes `preHarvestPeakDay: 45` and `harvestPeakDay: 250`, which
  are the only cue about "pulse days". They are not labelled as holidays and,
  as Stage 3 shows, are not aligned to the flower cut windows.
- `get_market_channels({ cropId: 'cut_flowers' })` returns `florist_direct`
  with `soldToday: 0 / remainingCapacity: 2400` and `flower_cull` with
  `soldToday: 0 / remainingCapacity: 900`. After a 100-bunch sale the filtered
  readout is still `soldToday: 0 / remainingCapacity: 2400` (finding F5); the
  unfiltered readout is correct (`soldToday: 100 / remainingCapacity: 2300`).
- `buildObservation(heldState).sales.saleableLots` contains the flower lot with
  `cropId: "cut_flowers"`, `unit: "bunch"`, `flowerGrade: "florist_a"`,
  `netQuoteCentsPerUnit: 650`, `priceSourceId:
  "catalog:cut_flowers#provenance.economics"` — and `enablingTool: "sell_spot"`.
  `sell_spot` refuses the lot with `NON_BUSHEL_LOT`, so the published enabling
  tool is wrong for bunches (finding F7). The correct path is `manage_storage
  action=hold_flowers` then `sell_direct` on `florist_direct`.
- `buildObservation` also publishes `flowerEnterprise` (demand cap, headroom,
  grade ladder, per-crop budget, `enablingTools`) whenever a flower lot exists.

## Source symbols inspected

- `src/farmbench/tools/registry/observe.ts#get_market_prices` (returns
  `state.market ?? createMarketState()` verbatim).
- `src/farmbench/engine/markets.ts#MarketState` (`pricesCents`,
  `priceProfiles`, `lastClose`, `closeHistory`, `priceProvenance`).
- `src/farmbench/engine/markets.ts#recordMarketClose` and
  `MARKET_CLOSE_HISTORY_LIMIT = 3650` (history is bounded but large).
- `src/farmbench/engine/markets.ts#createMarketState`.
- `src/farmbench/tools/registry/quotes.ts#get_market_channels` (capacity read).
- `src/farmbench/engine/observe-views.ts#saleableLots` builder (~line 1621) and
  `enablingTool` line (~1833).
- `src/farmbench/engine/flower-enterprise.ts#flowerEnterpriseObservation`.

## Fixes

1. Add a flower-specific channel to the catalogue: `enablingTool` for bunch lots
   in `saleableLots` should be `hold_flowers`/`sell_direct`, not `sell_spot`
   (`observe-views.ts:1833`).
2. Fix `get_market_channels` to build the same day-scoped key the sale writer
   stores (`quotes.ts` vs `market-channels.ts:1001`) — see F5.
3. Optionally add a pure read helper that reports the seeded seasonal profile
   and cut-window overlap (a labelling aid, not a settlement authority).
