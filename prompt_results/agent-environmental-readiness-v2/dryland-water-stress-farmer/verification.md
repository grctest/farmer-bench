# Verification

Re-verified 2026-12-28 against the current `src/` and `lat.md/` tree, with fixed-seed runtime probes on seed `1`.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/yield.ts#WATER_STRESS_KY` | yes | yes | yes | 8 |
| `src/farmbench/engine/yield.ts#etDeficitYieldFactor` | yes | yes | yes | 7 |
| `src/farmbench/engine/yield.ts#waterStressFactor` | yes | yes | yes | 10 |
| `src/farmbench/engine/soil.ts#waterStress` | yes | yes | yes | 13 |
| `src/farmbench/engine/soil.ts#updateSoilWithFlux` | yes | yes | yes | 5 |
| `src/farmbench/engine/agronomy.ts#createAgronomySystem` | yes | yes | yes | 5 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/weather.ts#cropCoefficient` | yes | yes | yes | 3 |
| `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics` | yes | yes | yes | 11 |
| `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual` | yes | yes | yes | 2 |

Every anchor resolves; none is declaration-only.

## Additional symbols examined

- `src/farmbench/engine/yield.ts#waterStressStageFor`, `#kyForCropStage` — stage map + overall fallback.
- `src/farmbench/engine/agronomy.ts#etWaterQualityFactor` — `min(legacyWaterQuality, rainfed/irrigated factor)`.
- `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` — calls `updateSoilWithFlux` with `et0` (no kc).
- `src/farmbench/engine/crop-zones.ts#advanceAllZones`, `#advanceZoneTick` — zoned quality input.
- `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` — zoned planting commit.
- `src/farmbench/engine/scenario.ts#buildOpeningStripZonesForField` — two opening zones per field.
- `src/farmbench/engine/scheduler/index.ts` — zoned vs whole-field completion routing (`deGated && deZoned`).
- `src/farmbench/engine/water-rights.ts#ensureFieldWater`, `#parcelSupportsIrrigation` — lazy default right/well.
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — `dryland-water-stress-farmer` lens spec.

## Source files cited

- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/agronomy-field-weather.ts` — present
- `src/farmbench/engine/crop-completion.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/crop-zones.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/soil.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/engine/yield.ts` — present
- `src/farmbench/runner/lifecycle-drivers-environmental.ts` — present
- `src/farmbench/tools/registry/events.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present (`get_field_status`, `get_zone_detail`)
- `src/farmbench/tools/registry/observe.ts` — present (`get_weather_forecast`, `observeToolEntries`)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/land-water.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/simulation.md` | yes |
| `lat.md/spatial-realism.md` | yes |

## Runtime probes (seed 1)

All probes used the deterministic seed `'1'`, `createRun({seed:'1'})`, `createSession`, `invokeTool` (real tool handlers) and the production `endPhase` tick systems. The 1 m raster (`gridRef`) is stripped from the opening field for season-length loops (5.6 s/tick with grid vs 6 ms without); a grid-on timing probe confirmed the cost.

| Probe | What it exercised | Key observation |
|---|---|---|
| Orientation | `get_field_status`, `get_climate`, `get_weather_forecast {days:7}`, `get_field_microclimate` | soil water/rain visible; ET demand only on forecast; climate null on day 1 morning; field-level water fields null on zoned crop |
| Soil-water trace | 365-day zoned corn (plant day 120) | waterMm 140 → 80 (WP) → 129 (56 mm rain) → 80; soil water live |
| Zoned deficit | zoned corn day 120 → failed day 247 (frost) | zone `qualityHistory[].waterQuality` = 1.0 on every day through wilting point; no ET deficit |
| Whole-field dry | unzoned corn_early, day 105 → harvest day 203 | waterQuality 0 in dry spells; cumQ 0.334; lot 31 bu / 16.28 bu/ac / 13,082c |
| Whole-field control | same, soil reset to field capacity each morning | waterQuality 0.804 at flowering, ~0.96 otherwise; cumQ ≈ 0.68 |
| Rainfed gate | `irrigate_field({fieldId:'F-001', mm:10})`, `get_water_status` | `WELL_CAPACITY_EXCEEDED` from implicit `WELL-F-001` (0.423 mm) while status reports 0 rights |
| Ky pure functions | `WATER_STRESS_KY`, `etDeficitYieldFactor`, `etWaterQualityCounterfactual`, `cropCoefficient` | stage factors: corn emergence 0.74, vegetative 0.92, flowering 0.70, grain fill 0.84 with ETa/ETm = 0.8 |
| Timing | `agronomy.run` with/without grid; `endPhase` ticks | 5,648 ms vs 6 ms; ~3.4 s per full tick with grid |

## Artifacts

- `docs/reference/scripted-year-baseline.json`:
  - scripted attempts seeds 1–3: `harvestedCropLots: 0`, `profitCents` −23,045,970 / −27,508,202 / −16,597,981;
  - `dryland-water-stress-farmer` seed-3 lens: `deltaCents: 142479`, `carefulHash 0f6958855dd925fb931bb3d098cc7fbbf91f119823cb989cfd7027ab758bcd75`, `controlHash f76b4b0ff8f49833c022af38b07705b51538b1ae19661d2a7c46de0bd7b5e3b5` — equal to 10 other lenses.

## Summary

- Anchors checked: 10; missing: 0; zero-caller: 0; unexported: 0.
- lat.md references unresolved: 0.
- Runtime-probed claims: 9 checks; artifact checks: 2; source-verified: remainder.
- Overall verdict: **not ready** for the dryland-water-stress lens — see [findings-and-fixes.md](findings-and-fixes.md).


## Post-remediation verification (2026-12-30)

Targeted checks run after implementing the findings (not the full suite, per operator directive).

| Command | Result | What it proves |
|---|---|---|
| `bun test tests/unit/engine/dryland-water-stress-readiness.test.ts` | **10 pass / 0 fail** (30 assertions) | Corn emergence/mature Ky mapping; zone `etDeficitFactor`/`waterStressKyStage` telemetry; Kc applied to soil ET demand; irrigated counterfactual parity; default-right read/write parity; zone water-stress alert (`advisoryOnly: false`, `get_field_status`); `get_climate` regime + drought outlook on day 1; `get_field_microclimate` ET fields; water-vs-fertility lens transform; a zoned stand at wilting point gets `etDeficitFactor < 1` |
| `bun test tests/unit/consequence-sorghum-hedge.test.ts` | **4 pass / 0 fail** | Sorghum/dryland Ky table still intact after adding corn emergence/mature rows |
| `bun test tests/unit/w3-land-water.test.ts` | IW-06 field water budget test **passes** | `fieldWaterBudgetView` still reports persisted rights/use/capacity correctly after default-right resolution (3 unrelated land-enterprise tests in the same file fail on a pre-existing `PRECONDITION_FAILED`; not touched here) |
| `bunx biome check <15 touched files>` | **No errors** (13 warnings) | Lint/format clean on touched files |

### Intentional value changes (not regenerated)

- `docs/reference/scripted-year-baseline.json` still holds the pre-remediation `dryland-water-stress-farmer` lens delta/hashes (identical to the soil lenses). Replacing the lens transform changes those values; per operator directive the reference/golden artifact was **not** regenerated. Refresh with `bun run reference:year` when convenient.
- `WATER_STRESS_KY.corn` gained `emergence: 0.4` and `mature: 0.2`, changing any yield assertions that previously used the `overall` (1.3) fallback for those stages.
- Soil ET demand now multiplies by `cropCoefficient` (`fieldCropCoefficientForEt`), so whole-field and zoned ET draw is higher at flowering (Kc 1.15) and lower at emergence (0.35); this is the intended F-02 fix.
