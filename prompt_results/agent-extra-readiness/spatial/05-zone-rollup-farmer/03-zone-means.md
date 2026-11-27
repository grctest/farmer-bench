# Stage 3 — Zone means

Question: does `qDayRollup` weight zone means by worked area or acreage rather than a plain arithmetic mean of cells?

## Source-verified rollup

`src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1198-1222`: for each zone, `mean = sum(cells)/cells.length` (`:1208-1213`, default 1 for empty); then `field = Σ(mean × zoneAcres) / Σ zoneAcres` (`:1214-1220`, default 1 when total acres ≤ 0). So **field aggregation is acreage-weighted**, but **each zone mean is an unweighted arithmetic mean of every cell** in that zone.

Live caller: `src/farmbench/engine/spatial/grid-tick.ts#closeNightChunks:779-788` builds `cellsByZone` from all strip cells (`:706-719`, `:782-785`) and passes `zone.acres` as `zoneAcres`.

## Runtime probe [runtime-probed]

`pure.ts`:

```
cellsByZone: { small: [0.3, 1] @10 ac, large: [1,1,1,1] @90 ac }
→ { byZone: { small: 0.65, large: 1 }, field: 0.965 }
worked-only { small: [0.3], ... } → { byZone: { small: 0.30 }, field: 0.93 }
```

The unworked `1` cell diluted the burned cell by 0.35 within the small zone. With acreage weighting, the field number moved only 0.035 (10% of the zone dilution) — so the "small zone cannot dominate" guarantee holds, but the "cell burn is not mean-diluted" guarantee fails (F1).

## Fix

Extend `qDayRollup` with `workedCellsByZone` and use only worked cells for the zone mean when present; thread the rasterized work-order mask from `advanceWorkOrder` through `applyGridTickToState` into `closeNightChunks`. Add the `[0.3,1] → 0.30` regression case.
