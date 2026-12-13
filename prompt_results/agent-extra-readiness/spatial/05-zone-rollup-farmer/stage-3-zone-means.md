# Stage 3 — Zone means

Question: drive `qDayRollup`; are zone means weighted by worked area or acreage rather than a plain arithmetic mean of cells?

## Source evidence

`qDayRollup` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:1198-1222`):

```
for each zone:
  mean = cells.length === 0 ? 1 : sum(cells) / cells.length
  byZone[zoneId] = round(mean, 6)
  weightedQualitySum += mean * zoneAcres[zoneId]
  totalZoneAcres += zoneAcres[zoneId]
field = totalZoneAcres <= 0 ? 1 : weightedQualitySum / totalZoneAcres
```

- **Within a zone:** plain arithmetic mean over the zone's cells. Cells are equal-area on a uniform raster, so this is equivalent to area weighting inside the zone. It is **not** worked-area weighting: `cellsByZone` in the live caller is built from every cell in the zone strips (`grid-tick.ts:1060-1068`), and unworked cells keep `qDay = 1` from allocation (`layers.ts:129`). A half-worked zone with damaged cells therefore has its damage averaged against pristine 1s.
- **Across zones:** acres-weighted correctly, so a small high-quality zone cannot outweigh a large low-quality zone.
- Empty input defaults to 1 (neutral), matching `zoneMean` in `layers.ts:188`.

## Live caller

`closeNightChunks` (`grid-tick.ts:949-1090`) → `applyGridTickToState` → agronomy tick (`agronomy.ts:2219`) → `runTick`. It is reached on every Night close of a cropped grid field.

## What is broken

- Not worked-area weighted within a zone (see above).
- A zone with zero cells returns 1, which can overstate a zone that was never sampled.

## Assessment

Cross-zone weighting is correct; within-zone weighting is footprint-based, not worked-area-based.

Runtime behavior: **not re-probed**.
