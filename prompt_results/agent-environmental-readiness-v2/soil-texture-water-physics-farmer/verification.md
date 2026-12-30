# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree. Static checks plus fixed-seed runtime probes (seed `1`); no live model provider was invoked.

## Evidence classes

- `source-verified` — read from current source at the cited path/symbol.
- `runtime-probed` — executed against the current tree with `bun` and the public dispatcher/tool surface.
- The full 365-day dispatcher loop was **not** executed. A phase tick costs ~0.55 s with `validate: false` (~13 min for 1,095 ticks) and ~1.5 s with validation (~36 min); the 13-day live trace plus a 365-day engine-level water-balance projection were used instead.

## Source symbol anchors (prompt)

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/soil.ts#createSoil` | yes | yes | yes | 15 |
| `src/farmbench/engine/soil.ts#fieldCapacityMmForTexture` | yes | yes | yes | 4 |
| `src/farmbench/engine/soil.ts#wiltingPointMmForTexture` | yes | yes | yes | 3 |
| `src/farmbench/engine/soil.ts#infiltrationCapacityMm` | yes | yes | yes | 9 |
| `src/farmbench/engine/soil.ts#hydraulicConductivityMmPerHour` | yes | yes | yes | 23 |
| `src/farmbench/engine/soil.ts#waterStress` | yes | yes | yes | 14 |
| `src/farmbench/engine/soil-grading.ts#soilClassYieldMultiplier` | yes | yes | yes | 15 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/tools/input-schema-fallbacks.ts` | yes | n/a | n/a | present |
| `src/farmbench/tools/input-schema-fallbacks.json` | yes | n/a | n/a | present |

## Source files cited

- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/soil-grading.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/agronomy-field-weather.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts` / `.json`
- `src/farmbench/tools/registry/observe.ts`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts`

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` (Soil) | yes |
| `lat.md/land-water.md` (Water rights, Irrigation timing) | yes |
| `lat.md/enterprise-economics.md` (soil grading) | yes |
| `lat.md/weather.md` (daily weather, field soil settlement) | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |

## Runtime probe 1 — public tool surface (seed `1`)

`createRun({ seed: '1' })` → `createSession` → `invokeTool`:

- `get_field_status { fieldId: 'F-001' }` → `OK`; returns `soil.texture: "loam"`, `soilWaterMm: 140`, `waterFilledPoreSpace: 0.35`, `trafficabilityReason: "trafficable"`.
- `get_soil_report {}` → `OK`; `coarseEstimate` is `status: "provisional"`, `basis: "soil_texture_initial_conditions"`, `texture: "loam"`, `confidence: "low"`, with the documented limitation.
- `get_soil_report { fieldId: 'F-001' }` → **`VALIDATION_ERROR`: `must NOT have additional properties`**. The tool schema exposes only `[cursor, days, from_day, limit, mode, to_day, year_index, zone_id]`; `fieldId`/`field_id` are absent.
- `get_soil_status { field_id: 'F-001' }` and `{ fieldId: 'F-001' }` → `OK` (the alias admits the field argument).
- `get_observation {}` → `OK`; field rows carry `soilTexture`, `fieldCapacityMm`, `wiltingPointMm`, `hydraulicConductivityMmPerHour`, `infiltrationCapacityMmPerHour`.

Observation payload for the opening loam field (seed `1`):

```
soilTexture: "loam"
fieldCapacityMm: 200
wiltingPointMm: 80
hydraulicConductivityMmPerHour: 26.05
infiltrationCapacityMmPerHour: 52.1
soilClass: "B"
soilClassMultiplier: 0.85
evidenceStatus: "untracked"
waterFilledPoreSpace: 0.35
trafficabilityReason: "trafficable"
```

Per-texture `evidenceStatusFor('soil-<texture>-field-capacity-mm')`:

| Texture | Status |
|---|---|
| sand | `untracked` |
| sandy_loam | `untracked` |
| loam | `untracked` |
| silt_loam | `provisional` |
| clay_loam | `untracked` |
| clay | `untracked` |

## Runtime probe 2 — 13-day live dispatcher trace (seed `1`, loam field)

Direct `endPhase` loop on the created run (official weather for seed `1`, production flux), morning readings:

| Day | Soil water (mm) | `waterStress` | Trafficability | Rain 24h (mm) |
|---|---|---|---|---|
| 2 | 138.7 | 0.51 | trafficable | 2.1 |
| 5 | 135.3 | 0.54 | trafficable | 5.8 |
| 8 | 128.4 | 0.60 | trafficable | 0 |
| 13 | 131.9 | 0.57 | trafficable | 15.4 |

Running from 140 mm at day 1, the field drew down to 119.7 mm by day 12, then a 15.4 mm rain event recharged it to 131.9 mm. No runoff was observed.

## Runtime probe 3 — texture water properties and infiltration (seed `1`)

`createSoil` values and a single 6-hour event at the production `hours: 6` with `precipMm = daily/4`:

| Texture | FC (mm) | WP (mm) | Ksat @3% (mm/h) | Inf cap/h | 6h cap | Runoff @50/100/150 mm day |
|---|---|---|---|---|---|---|
| sand | 120 | 40 | 123.60 | 247.20 | 1483.2 | 0 / 0 / 0 |
| sandy_loam | 120 | 40 | 61.80 | 123.60 | 741.6 | 0 / 0 / 0 |
| loam | 200 | 80 | 25.75 | 51.50 | 309.0 | 0 / 0 / 0 |
| silt_loam | 200 | 80 | 15.45 | 30.90 | 185.4 | 0 / 0 / 0 |
| clay_loam | 260 | 110 | 8.24 | 16.48 | 98.9 | 0 / 0 / 0 |
| clay | 260 | 110 | 3.09 | 6.18 | 37.1 | 0 / 0 / 0.4 |

Across seeded years 1–5, the maximum daily precipitation is 11.0 / 57.4 / 40.9 / 13.3 / 48.2 mm — all below the 6-hour capacity of every texture. Texture-limited runoff never fires.

## Runtime probe 4 — 365-day engine-level water balance (seed `1`)

Using `weatherForRunDay({ seed: '1' })` with the production flux (`precip/4`, `et0/4`, `hours: 6`) and a maize season (day 120–276, stage `Kc`), same water-stress channel as `agronomy.ts`:

| Texture | Rainfed mean season water quality | 25 mm demand irrigation mean | Demand-irrigation stress days | Runoff |
|---|---|---|---|---|
| sand / sandy_loam | 0.000 | 0.837 | 44 | 0 |
| loam / silt_loam | 0.000 | 0.822 | 41 | 0 |
| clay_loam / clay | 0.000 | 0.802 | 41 | 0 |

Seed `1` resolves to the `drought` climate regime (`climateRegimeForYear('1', 0) === 'drought'`): 201.7 mm precipitation and 2,026.8 mm ET0 over 365 days.

## Summary

- Anchors checked: 10 (8 symbols + 2 fallback files); missing: 0; unexported: 0; zero-caller among cited production paths: 0.
- Runtime probes executed: 4 (tool surface, 13-day live trace, runoff sweep, 365-day engine water balance).
- Not executed: full 365-day dispatcher session; harvest settlement under a real planted stand.
- `lat.md` references unresolved: 0.


## Implementation verification (2026-12-30)

Re-ran targeted checks against the post-implementation tree. The 2026-12-28 probe evidence above is retained as the original audit record; the results below supersede its stale rows.

### Targeted test commands and results

| Command | Result |
|---|---|
| `bun test tests/unit/soil-texture-water-physics-farmer.test.ts` | 10 pass / 0 fail (F1–F9 regression tests) |
| `bun test tests/unit/engine/w2-soil-water-nutrient-physics.test.ts` | 24 pass / 0 fail |
| `bun test tests/property/engine/soil.test.ts` | 4 pass / 0 fail (water conservation property) |
| `bun test tests/unit/engine/grid-audit-fixes.test.ts` | 17 pass / 0 fail (kernel/oracle parity supplies the texture drainage rate) |
| `bun test tests/unit/catalog/parcels.test.ts` | pass |
| `bunx biome check` on touched files | clean apart from pre-existing warnings |

### Public tool surface probe (seed `1`, 2026-12-30)

- `get_soil_report { fieldId: 'F-001' }` → **OK** (previously `VALIDATION_ERROR`).
- `get_soil_report { field_id: 'F-001' }` → **OK**.
- `get_soil_report { cursor: 0 }` → **OK** (standard read args preserved via `schemaWithExtraArgs`).
- `get_field_status { fieldId: 'F-001' }` → **OK**; new `soilWater` block:
  `fieldCapacityMm: 200`, `wiltingPointMm: 80`, `availableWaterMm: 120`, `hydraulicConductivityMmPerHour: 26.05`, `infiltrationCapacityMmPerHour: 10.42`, all four evidence values `provisional`.
- `get_observation {}` → field row carries `evidenceStatus: 'provisional'` and per-property `soilEvidence`.

### Infiltration / texture table checks

- All six textures have distinct field-capacity/wilting pairs: 90/25, 140/50, 200/80, 230/95, 260/110, 300/135.
- A 50 mm day (four 12.5 mm quarter events at `hours: 6`) yields positive runoff on clay and 0 on sand.
- Equally wet sand and clay: sand drains more and ponds less; clay stays non-trafficable longer under equal ET.
- `etWaterQualityFactor` with `legacyBinds: false`: corn vegetative at 50% ET → 0.8 (Ky curve) vs 0.5 when the legacy term binds.
- `withOrganicMatter(loam, ±2)` moves field capacity up/down accordingly.

### Pre-existing/unrelated failures observed (not chased)

- `tests/unit/catalog/source-register.test.ts` (`summary.withUrl` is 0 across the whole register).
- `tests/unit/observation-completeness.test.ts` (`field.cropStand.qualityHistory` undefined in `observe-views.ts`).
- `tests/unit/land-fixes-auctions-observation.test.ts` (auction/CRP validation codes).

### Golden / reference artifacts

Intentional behaviour changes (texture tables, infiltration intake, organic-matter capacity, texture drainage, Ky-only water channel, texture lens) make committed goldens/reference deltas stale. They were not regenerated per the operator directive; regenerate with the standard reference commands before shipping if the pipeline requires fresh goldens.
