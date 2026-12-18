# Stage 1 - Field soil texture orientation

## What works (source-verified)

- `src/farmbench/engine/soil.ts#createSoil(texture)` derives field capacity and
  wilting point from the texture tables (`#CAPACITY` 120 sand/sandy_loam, 200
  loam/silt_loam, 260 clay_loam/clay; `#WILTING` 40/80/110 mm), seeds
  per-texture nutrients, bulk density, saturation and N baselines, and opens at
  70% of field capacity.
- `#fieldCapacityMmForTexture` and `#wiltingPointMmForTexture` are the
  exported authorities used by soil, zone, spatial, scenario and tool code.
- Acquired fields now get texture from their parcel's soil class:
  `src/farmbench/tools/registry/leases.ts#soilTextureForClass` (A* ->
  silt_loam, C* -> clay_loam, else loam) is used by lease, purchase and
  negotiated-lease creation (lines 511, 661, 993) and by
  `src/farmbench/tools/registry/land-auctions.ts#fieldForParcel` (lines
  38-63). This is the remediation that partially resolves the old M2.
- `get_field_status` publishes `soil.texture`, organic matter, water mm,
  water-filled pore space and the trafficability reason
  (`src/farmbench/tools/registry/observability.ts#getFieldStatus`, lines
  589-600, 637-640); the turn observation also publishes `soilTexture`,
  `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour` and
  `infiltrationCapacityMmPerHour` (`src/farmbench/engine/observe-views.ts`
  lines 3641-3657).
- `get_soil_report` publishes the soil class ceiling, its provenance
  (`soilClassYieldTableProvenance`) and, before any completed test, a
  low-confidence texture prior (`src/farmbench/engine/soil-test.ts`
  `#createSoilClassCoarseEstimate`, basis `soil_texture_initial_conditions`).

## Gaps for an agent

- No per-constant evidence on the texture water fields. The turn observation
  stamps one blanket `evidenceStatus` derived from
  `evidenceStatusFor('soil-silt-loam-field-capacity-mm')` for every field
  (`src/farmbench/engine/observe.ts` lines 4403-4411), regardless of the
  field's texture; `observe-views.ts` line 3463 also writes a literal
  `'provisional'` that observe.ts overwrites. No `provisionalConstantId` is
  published anywhere in the field read. `PROVISIONAL_REGISTER`'s only
  texture-hydraulic rows are silt-loam
  (`src/farmbench/catalog/provisional.ts` lines 82-108), so a
  clay or sand field's provenance cannot be expressed (old M1, still present).
- The opening field is still hardcoded loam: `src/farmbench/engine/scenario.ts`
  line 99 `createSoil('loam')` inside `startingSoil`, even though the opening
  parcel is class B and every acquired parcel now goes through the class
  proxy. It happens to agree for B, but the opening is not derived (old M2,
  partially resolved).
- `soilTextureForClass` is duplicated verbatim in `leases.ts` (146-150) and
  `land-auctions.ts` (38-42) with no catalog table behind it; two copies can
  drift. `lease_pasture` still materializes a field with
  `soilClass: 'loam'` (a texture name in a class field) and
  `createSoil('loam')` (`leases.ts` lines 1540-1543).
- Texture is never mutated after field creation (no writer found for
  `soil.texture` outside `createSoil`), so the class-to-texture proxy at
  acquisition is the only way an agent sees a second texture.
- The soil-test prior is explicitly a generic proxy: it reports
  `confidence: 'low'`, `basis: 'soil_texture_initial_conditions'` and a
  limitations string, and estimates no nitrate/ammonium.

## Verdict

**Exposed and functional** for water limits, and texture diversity is now
reachable through parcel acquisition. Provenance is still weak: one hardcoded
silt-loam evidence label for all fields, a hardcoded opening texture, and a
duplicated class-to-texture proxy.
