# Stage 1 - Field soil texture orientation

## What works (source-verified)

- `src/farmbench/engine/soil.ts#createSoil(texture)` derives field capacity and
  wilting point from the texture tables: capacity 120 (sand, sandy_loam), 200
  (loam, silt_loam), 260 (clay_loam, clay) mm; wilting 40/80/110 mm. It also
  seeds per-texture nutrients, N baselines, bulk density and saturation.
- `#fieldCapacityMmForTexture` and `#wiltingPointMmForTexture` are the
  exported authorities used by soil, zone, spatial and tool code.
- `get_field_status` publishes the texture, water content, FC/WP-derived
  figures and stress readouts; `assess_mineral_status` and soil-test reads add
  more.
- Organic matter raises retention (`#organicMatterWaterRetentionBonusMm`) and
  conductivity (`hydraulicConductivityMmPerHour(texture, OM)`).

## Gaps for an agent

- Texture-derived observation fields carry no evidence/provisional flag
  (the prompt's own Medium caveat). The provisional register does have a
  `soil-silt-loam-field-capacity-mm` row (`la` values at +-15%), yet the field
  readout does not say which numbers are calibrated and which are provisional.
  Fix: stamp `evidenceStatus`/`provisionalConstantId` on the texture water
  fields in the observation.
- The opening field is always `loam` (`src/farmbench/engine/scenario.ts` line
  99, `createSoil('loam')`) regardless of the parcel's soil class (A+/A/B/C in
  `parcels.json`). The class and the texture are independent, so a C-class
  parcel gets loam physics plus a C-class yield ceiling; the texture lens only
  sees one texture at opening (Medium).

## Verdict

**Exposed and functional** for water limits; provenance and texture diversity
are weak.
