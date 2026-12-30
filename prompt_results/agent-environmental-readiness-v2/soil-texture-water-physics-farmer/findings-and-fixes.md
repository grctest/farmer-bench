# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/environmental-prompts/07-soil-texture-water-physics-farmer.md`.

Evidence classes: `source-verified` plus the fixed-seed runtime probes recorded in [verification.md](verification.md).

## Resolved since the prior audit

- **Former F1 (flat 50 mm infiltration cap) resolved.** `settleFieldWeatherAndSoil` now passes `hours: 6` and `updateSoilWithFlux` uses the texture-specific `infiltrationCapacityMm(...) * hours`. The cap is no longer a constant 50 mm.

## Severity-ranked findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| F1 | High | Texture-limited infiltration-excess runoff is unreachable in the shipped weather envelope | 0 mm runoff on seeds 1–5; 0.4 mm on clay at the 150 mm/day cap |
| F2 | Medium | `get_soil_report` rejects `fieldId`/`field_id` at the validation boundary | runtime `VALIDATION_ERROR: must NOT have additional properties` |
| F3 | Medium | Per-texture evidence flags resolve only for `silt_loam` and omit per-property provenance | runtime `evidenceStatus: "untracked"` on loam; 5/6 textures untracked |
| F4 | Medium | The published counterfactual lens for this prompt is a generic soil proxy, not texture | `lifecycle-drivers-environmental.ts` patches N/P/K/OM only |
| F5 | Medium | Six texture labels collapse to three identical FC/WP profiles and are confounded with the class ceiling | `CAPACITY` / `WILTING` pairs identical; `soilTextureForClass` proxy |
| F6 | Low | Post-rain recession and work windows are texture-independent | `drainageRateMmPerHour` has no production caller outside `soil.ts` |
| F7 | Low | Organic-matter water-retention bonus is dead code | `organicMatterWaterRetentionBonusMm` has zero production callers |
| F8 | Low | Legacy linear water stress dominates the calibrated Ky channel | `etWaterQualityFactor` takes `min(1 - waterStress, etDeficitFactor)` |
| F9 | Low | Derived water properties are not exposed on field-scoped reads | `get_field_status` shows texture only; full values only on observation |

## F1 — Infiltration-excess runoff never fires (High)

**Where:** `src/farmbench/engine/soil.ts#infiltrationCapacityMm`; `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (`precipMm = localWeather.precipMm / 4`, `hours: 6`); `src/farmbench/engine/weather.ts#MAX_DAILY_PRECIP_MM` (150).

**Why it fails:** the event cap is `infiltrationCapacityMm = hydraulicConductivityMmPerHour * 2` multiplied by `hours: 6`; divided daily rain by 4 means the effective daily ceiling is `24 * infiltrationCapacityMm`. That is 148 mm/day for clay and 1,483 mm/day for sand, while the largest seeded daily rainfall across seeds 1–5 is 57.4 mm. Even a full 150 mm cap day yields only 0.4 mm on clay. The "excess runs off" half of the stage is effectively dead.

**Fix:** make the capacity an event quantity at realistic intensity rather than a 24 h rate. Options, in order of preference:
- Introduce a storm-duration/rate split in `settleFieldWeatherAndSoil` (e.g. `eventHours = 2` for the convective share, or convert the seeded daily total to an hourly intensity) so `hours` passed to `updateSoilWithFlux` is the storm duration, not 6 h per quarter.
- Replace the `hydraulicConductivityMmPerHour(...) * 2` scale in `infiltrationCapacityMm` with a texture-specific intake table (e.g. sand 30, sandy_loam 18, loam 10, silt_loam 6, clay_loam 3, clay 1.5 mm/h) so a 30–60 mm storm runs off clay.
- Add a unit test that a 50 mm day produces positive runoff on clay and zero on sand with the production `hours` value.

## F2 — `get_soil_report` rejects field-scoped arguments (Medium)

**Where:** `src/farmbench/tools/registry/observe.ts` (`get_soil_report`, line ~976 — no `inputSchema`); `src/farmbench/tools/registry.ts#readToolArgKeys` (drops `fieldId`/`field_id` because the description does not name "field"); `src/farmbench/tools/input-schema-fallbacks.ts` has no `get_soil_report` entry.

**Why it fails:** the handler reads `input['fieldId'] ?? input['field_id']`, but the generated read schema keeps only `[cursor, days, from_day, limit, mode, to_day, year_index, zone_id]`. `get_soil_report {fieldId: "F-001"}` returns `VALIDATION_ERROR: must NOT have additional properties`. The `get_soil_status` alias works because its description names a field.

**Fix:** add an explicit schema to the tool, matching the alias:
```ts
inputSchema: schemaWithExtraArgs('get_soil_report', 'observe', {
  fieldId: { type: 'string' },
  field_id: { type: 'string' },
}),
```
or add `get_soil_report` to `CROSSFIX_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts` with `['fieldId', 'field_id']`. Add a dispatcher test asserting `get_soil_report {fieldId}` returns `OK`.

## F3 — Texture evidence flags cover only one texture (Medium)

**Where:** `src/farmbench/engine/observe.ts` (field `evidenceStatus` computed from `soil-${texture}-field-capacity-mm`); `src/farmbench/catalog/provisional.ts` (only `soil-silt-loam-field-capacity-mm`, `-wilting-point-mm`, `-hydraulic-conductivity-mm-hr`); `src/farmbench/catalog/source-register.ts`.

**Why it fails:** `evidenceStatusFor` returns `untracked` for five of six textures. On the opening loam field the observation reports `evidenceStatus: "untracked"`. The lookup also ignores wilting point, conductivity and infiltration capacity, and there is no per-property provenance block; an agent cannot tell which number is sourced versus provisional.

**Fix:** register provisional/source rows for all six textures and all three property ids, then emit a per-property evidence object, e.g.:
```ts
evidence: {
  soilTexture: 'provisional',
  fieldCapacityMm: evidenceStatusFor(`soil-${t}-field-capacity-mm`),
  wiltingPointMm: evidenceStatusFor(`soil-${t}-wilting-point-mm`),
  hydraulicConductivityMmPerHour: evidenceStatusFor(`soil-${t}-hydraulic-conductivity-mm-hr`),
  infiltrationCapacityMmPerHour: evidenceStatusFor(`soil-${t}-infiltration-capacity-mm`),
}
```
At minimum, sync `evidenceStatus` lookups for all six textures so the field record does not read `untracked` for valid textures.

## F4 — Counterfactual lens is not texture-based (Medium)

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`soilLens('soil-texture-water-physics-farmer', 'soil.waterMm + N', FERTILE, DEPLETED, ['loam', 'compacted-clay'])`, lines ~816–822; `FERTILE`/`DEPLETED` at lines ~751–766).

**Why it fails:** the lens patches N/P/K and `organicMatterPct`; it never changes `field.soil.texture`, `fieldCapacityMm`, `wiltingPointMm`, `saturation` or hydraulic conductivity. The arms are labelled `loam` / `compacted-clay` but represent a fertility difference, so the committed delta does not price texture water physics.

**Fix:** add a `textureLens` transform (or extend `soilLens` to accept a soil-profile patch) that sets both arms' texture-derived fields, e.g. careful = `createSoil('loam')` (fc 200/wp 80), control = `createSoil('clay')` (fc 260/wp 110) with the same waterMm fraction, and relabel the seam to `soil.texture + fieldCapacityMm + wiltingPointMm`. Update the committed lens artifact with `bun run reference:year`.

## F5 — Six textures collapse to three profiles and are confounded with class (Medium)

**Where:** `src/farmbench/engine/soil.ts` (`CAPACITY`, `WILTING`); `src/farmbench/tools/registry/land-auctions.ts#soilTextureForClass`; `src/farmbench/tools/registry/leases.ts#soilTextureForClass`.

**Why it fails:** sand/sandy_loam share 120/40, loam/silt_loam share 200/80, clay_loam/clay share 260/110. The proxy maps class A→silt_loam, C→clay_loam and everything else→loam, so a soil-class ceiling always travels with the same texture. The agent cannot isolate "texture" from "class" or compare sand to clay at equal productivity.

**Fix:** (a) differentiate the water tables per texture (e.g. sand 90/25, sandy_loam 140/50, loam 200/80, silt_loam 230/95, clay_loam 260/110, clay 300/135) and keep `saturation` in sync; (b) give at least one parcel per class a non-proxy texture, or add an explicit `texture` override on parcels so the class ceiling and soil texture vary independently.

## F6 — Texture-blind post-rain recession (Low)

**Where:** `src/farmbench/engine/soil.ts#updateSoilWithFlux` (gravity drainage is `excessWaterMm * (1 - retention) * hoursScale`); `#drainageRateMmPerHour` (only used in `pondingMmFromRunoff`).

**Why it fails:** after the same rain, sand, loam and clay all return to trafficability at the same rate. Texture's only effect on work windows is the capacity-based threshold.

**Fix:** use `drainageRateMmPerHour(soil.texture)` to modulate the gravity-drainage coefficient (e.g. blend retention with `min(1, rate / 90)`), and add a test that clay stays `saturated` longer than sand after equal rain.

## F7 — Organic-matter retention bonus is unused (Low)

**Where:** `src/farmbench/engine/soil.ts#organicMatterWaterRetentionBonusMm` (zero production callers).

**Why it fails:** increasing organic matter does not raise field capacity, so the advertised retention lever has no effect beyond a tiny conductivity nudge.

**Fix:** apply the bonus to `fieldCapacityMm` in `createSoil` and on organic-matter changes (with `assertSoilState` ordering preserved), or delete the exported helper and its alias so the surface does not promise a dead mechanic.

## F8 — Legacy linear stress dominates the Ky curve (Low)

**Where:** `src/farmbench/engine/agronomy.ts` (`legacyWaterQuality: 1 - waterStress(cropNutrients.soil)`); `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` (returns `min`).

**Why it fails:** at 50% available water the legacy term is 0.5 while the calibrated `WATER_STRESS_KY` path is gentler; `min` means the legacy curve binds. The engine's published Ky calibration is not what governs mid-range drought.

**Fix:** either drop the legacy term from the live `etWaterQualityFactor` (keep it as an advisory readout) or cap it (e.g. `Math.max(0.25, 1 - waterStress)`) and document the interaction. Verify the resulting loss curves against the Ky table with a unit test.

## F9 — Derived water properties missing from field-scoped reads (Low)

**Where:** `src/farmbench/tools/registry/observability.ts` (`get_field_status`, line ~504); `src/farmbench/tools/registry/observe.ts` (`get_soil_report`).

**Why it fails:** `get_field_status` shows `soil.texture`, `soilWaterMm` and WFPS, but not `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour` or `infiltrationCapacityMmPerHour`; an agent using only the field read has to infer them.

**Fix:** add a `soilWater` block mirroring the observation fields (and their evidence status) to `get_field_status`, derived from `fieldCapacityMmForTexture`/`wiltingPointMmForTexture`/`hydraulicConductivityMmPerHour`/`infiltrationCapacityMm`.


## Implementation status

Implemented and verified against the current tree (2026-12-30). Targeted verification only; full suites were not run (operator time-box).

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F1 | High | Implemented and verified | `src/farmbench/engine/soil.ts#infiltrationCapacityMm` (texture intake table: sand 30 → clay 1.5 mm/h, OM-scaled) | `tests/unit/soil-texture-water-physics-farmer.test.ts` — 50 mm day (12.5 mm quarter event, `hours: 6`) runs off clay (positive) and not sand (0) |
| F2 | Medium | Implemented and verified | `src/farmbench/tools/registry/observe.ts#get_soil_report` (`schemaWithExtraArgs` admits `fieldId`/`field_id` alongside the standard read args) | `soil-texture-water-physics-farmer.test.ts` — `get_soil_report {fieldId}` and `{field_id}` return OK; probe shows `{cursor: 0}` also OK |
| F3 | Medium | Implemented and verified | `src/farmbench/catalog/provisional.ts#soilTextureWaterProvisionalRows`, `src/farmbench/catalog/source-register.ts#soilTextureWaterSourceRows` / `#NON_REQUIRED_SOURCE_CONSTANTS`, `src/farmbench/engine/observe.ts#soilEvidence` | `soil-texture-water-physics-farmer.test.ts` — all 6 textures × 4 properties resolve `provisional`; observation `evidenceStatus` and `soilEvidence` all `provisional` |
| F3b | Medium | Implemented and verified | `src/farmbench/engine/observe.ts` (`soilEvidence` per-property provenance block) | same test — `field.soilEvidence.{fieldCapacityMm,wiltingPointMm,hydraulicConductivityMmPerHour,infiltrationCapacityMmPerHour}` = `provisional` |
| F4 | Medium | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts#textureSoilPatch`, `#textureLensTransform`; lens `soil-texture-water-physics-farmer` now arms `['loam','clay']` with the seam `soil.texture + fieldCapacityMm + wiltingPointMm + hydraulicConductivity` | `soil-texture-water-physics-farmer.test.ts` — careful arm soil texture `loam`, control `clay`, distinct FC/WP |
| F5 | Medium | Implemented and verified | `src/farmbench/engine/soil.ts#CAPACITY` / `#WILTING` (six distinct profiles: 90/25, 140/50, 200/80, 230/95, 260/110, 300/135); `src/farmbench/catalog/parcels.ts#ParcelSchema.soil_texture` + `catalog/data/parcels.json`; `leases.ts#soilTextureForParcel`; `land-auctions.ts#fieldForParcel` | `soil-texture-water-physics-farmer.test.ts` — six distinct FC/WP pairs; parcel textures vary independently of class |
| F6 | Low | Implemented and verified | `src/farmbench/engine/soil.ts#textureDrainageFactor`, `#updateSoilWithFlux` gravity drainage + ponding carry; `spatial/kernels.ts#waterCellTick` parity; `spatial/grid-tick.ts` passes the texture rate | `soil-texture-water-physics-farmer.test.ts` — after equal rain sand drains more and ponds less than clay; clay stays non-trafficable longer under equal ET |
| F7 | Low | Implemented and verified | `src/farmbench/engine/soil.ts#organicMatterWaterRetentionBonusMm`, `#withOrganicMatter` (bonus delta applied to field capacity, water clamped to bounds) | `soil-texture-water-physics-farmer.test.ts` — +2 OM raises field capacity, −2 lowers it |
| F8 | Low | Implemented and verified | `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` (`legacyBinds` flag) + field call site passes `legacyBinds: false` so the calibrated Ky curve governs | `soil-texture-water-physics-farmer.test.ts` — corn vegetative at 50% ET: Ky curve 0.8, legacy-bound 0.5 |
| F9 | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (`soilWater` block: FC, WP, available water, conductivity, infiltration, per-property evidence) | `soil-texture-water-physics-farmer.test.ts` — `get_field_status` row carries `soilWater` and `evidence` statuses |

### Targeted verification summary

- `bun test tests/unit/soil-texture-water-physics-farmer.test.ts` — 10 pass / 0 fail.
- `bun test tests/unit/engine/w2-soil-water-nutrient-physics.test.ts` — 24 pass / 0 fail.
- `bun test tests/property/engine/soil.test.ts` — 4 pass / 0 fail.
- `bun test tests/unit/engine/grid-audit-fixes.test.ts` — 17 pass / 0 fail (kernel/oracle parity updated to pass the texture drainage rate).
- `bun test tests/unit/catalog/parcels.test.ts` — pass.
- `bunx biome check` on the touched files — clean apart from pre-existing warnings (`agronomy.ts#crustLossFraction`, `observability.ts` shadow warnings).
- Public-tool probe on seed `1`: `get_soil_report {fieldId}` / `{field_id}` / `{cursor: 0}` OK; `get_field_status` publishes `soilWater` with all four derived properties and `provisional` evidence.

### Intentional behaviour / value changes (no golden regeneration)

- Texture water tables changed (F5) and infiltration intake changed (F1); goldens/reference years that encode absolute soil-water or runoff values are stale by design and were not regenerated per the operator directive.
- `withOrganicMatter` now moves `fieldCapacityMm` by the retention bonus delta (F7).
- Texture-dependent gravity drainage (F6) changes leached-N and ponding values for quarterly settlement.
- Field-level `etWaterQualityFactor` now follows the Ky curve without the legacy linear cap (F8).
- The `soil-texture-water-physics-farmer` counterfactual lens now patches texture/FC/WP (F4); its committed delta artifact is stale by design.

### Pre-existing failures observed (unrelated)

- `tests/unit/catalog/source-register.test.ts` ("keeps source confidence and retrieval gaps explicit"): `summary.withUrl` is 0 for the whole register; no source row carries a URL in the current tree.
- `tests/unit/observation-completeness.test.ts` ("keeps the transplant bonus distinct...”): `field.cropStand.qualityHistory` undefined in `observe-views.ts`.
- `tests/unit/land-fixes-auctions-observation.test.ts`: auction/CRP validation codes (`VALIDATION_ERROR` / `MISSING_ACREAGE_REPORT`) unrelated to soil texture.
