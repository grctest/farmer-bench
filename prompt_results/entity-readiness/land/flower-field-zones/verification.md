# Verification — flower field zones (`flower_field_zones`)

Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Evidence classes used
- **source-verified:** direct reads of `src/farmbench/**` in this session (cited per claim).
- **committed-artifact:** `catalog/data/*.json`, README/CHANGELOG text and dated files read from disk; not proof of current runtime behavior.
- **runtime-probed:** none. No dispatcher probe, `bun test`, `bun run check`, or model provider was run.
- **historical:** prior dated audit folders and CHANGELOG entries; used only to locate candidate probes.

## Verified symbol inventory (current source)
- Live: `CROP_IDS` flower entries, `createFlowerCuttingState`, `cutsThisYear`, `validateZonePlant`, `plantZone`, `advanceZoneTick`/`advanceAllZones`, `isZoneMature`, `microclimateForField`, `floweringHeatGroup`, `withStandTelemetry`, `flowerGrade`, `harvestZone` bunch units.
- Open: cut ordinal in `lotId` and per-cut history/parity (F-07), flower-cut work-order op/crew (F-08), flower GDD targets (F-11), per-zone history mirror (F-06).

## Source-derived arithmetic (not runtime)
- `harvestZone` lotId = `L-${fieldId}-${zoneId}-${cropId}` has no cut ordinal (`crop-zones.ts:995`); flower lot unit is `FLOWER_SALE_UNIT` with null test weight (1000-1006).
- Flower GDD falls back to 1200 target / 10 °C base when `ZONE_GDD_TARGETS`/`ZONE_GDD_BASE_C` lack the crop (`crop-zones.ts:480-481,824`).

## Boundaries
- No runtime probe; no claim of dispatcher reachability or 365-day terminal state.
- Economics not established; do not infer zone profitability from a scripted reference or one seed.
