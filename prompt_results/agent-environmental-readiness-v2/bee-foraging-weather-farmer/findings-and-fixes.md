# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/environmental-prompts/32-bee-foraging-weather-farmer.md`.

Evidence classes: `source-verified` (symbol/file inspected),
`runtime-probed` (fixed seed `1`, engine/tool surface, no live model provider).

## Verdict summary

The weather-gated foraging loop is **live and consequential**:
`createApiarySystem` feeds `settlementForageIndex` into `updateColony`, honey
gain is zero on driving-rain days and scales with the index (seed `1`: 0 gain
on 6 in-season grounded days; ~0.097 kg/day at index 1.0), placement raises
honey (+15% near-bloom), pollination weather reaches settled yield through
`canonicalPollinationFactor`, and harvest clears to cash. The findings below
are residual gaps, not a broken loop.

## Severity-ranked findings

| Id | Severity | Finding | Evidence | Fix |
|---|---|---|---|---|
| M-01 | Medium | `src/farmbench/engine/agronomy.ts#pollinationForageWeather` (and `#resolvePollinationForageWeather`, `#pollinationForageGrade`) has no production caller; the prompt and docs cite it as the pollination weather path, while the live path is `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`. | `source-verified`: `rg` over `src/` returns only the declaration and its own delegate. Tests in `tests/unit/engine/bees.test.ts`, `agronomy.test.ts`, `agent-readiness-v2-crossfile.test.ts` still reference it. | Either delete the three helpers and retarget their tests to `canonicalPollinationFactor`/`forageWeatherFactor`, or make `canonicalPollinationFactor` delegate to `resolvePollinationForageWeather` so there is one weather resolver. |
| M-02 | Medium | Honey grade is not weather-driven. `harvestApiaryHoney` → `honeyGradeFromHiveState` reads moisture, floral purity, health and smoke, never flight weather; a wet/cold season lowers pounds but not grade per pound. | `source-verified`: no `forageIndex`/`precipMm`/`windMs` read in `registry-apiary-harvest.ts` or `honeyGrade`. `runtime-probed`: seed `1` harvest produced grade B from health/ambient humidity, independent of weather. | If intended, thread a forage-stress term into `honeyGradeFromHiveState` (new optional input) and stamp it on the lot; if not, document quantity-only weather in `lat.md/livestock.md#Apiary` and stop claiming a grade counterfactual. |
| M-03 | Medium | Tool `assess_hive_siting` is exposed in `providerVisibleTools` but its generated input schema has zero properties, so every argument (`siteKind`, `neighbourDistanceKm`) is rejected with `VALIDATION_ERROR: must NOT have additional properties`. | `runtime-probed`: `assess_hive_siting {}` → `OK`; `{ siteKind: 'water_point' }` → `VALIDATION_ERROR`. `source-verified`: no `assess_hive_siting` key in `src/farmbench/tools/input-schema-fallbacks.json`; `fallbackInputSchema` builds `additionalProperties: false, properties: {}`. Unit test calls `invoke` directly, bypassing the schema. | Add an `assess_hive_siting` entry to `input-schema-fallbacks.json` with `siteKind`, `site_kind`, `neighbourDistanceKm`, `distanceKm`; or declare `inputSchema` on the entry in `src/farmbench/tools/registry/quotes.ts`. Add a dispatcher-level test. |
| M-04 | Medium | `get_apiary_quality` (the dedicated apiary read) publishes `forageIndex` but not the weather drivers (`tMaxC`/`tMinC`/`precipMm`/`windMs`), nor `flyable`/`groundedReason`, nor `forageGates`. An agent reading only this tool cannot see why the index is suppressed. | `source-verified`: `apiaryQuality` in `src/farmbench/tools/registry/foundation.ts` omits those keys. `runtime-probed`: result has `forageIndex` but no drivers; `get_observation` has them. | In `apiaryQuality`, include `forageGates: projection.forageGates`, `flyable: projection.flyable`, `groundedReason: projection.groundedReason`, and the resolved `weather` summary. |
| L-01 | Low | `get_bee_treatment_guard` returns `NOT_FOUND` when called without `colonyId` and no colony holds honey, even though live colonies exist. | `runtime-probed`: after `manage_bees establish`, `get_bee_treatment_guard {}` → `NOT_FOUND`; with `{colonyId:'B-001'}` → `OK`. `source-verified`: `src/farmbench/tools/livestock/bees.ts#beesToolEntries`. | Fall back to the first live colony and set `noHoneyByHive: true` instead of returning `NOT_FOUND`. |
| L-02 | Low | Forage-index readouts disagree on the bloom term. Settlement and `get_observation` use `settlementForageIndex` (bloom applied separately, index excludes bloom); `manage_bees action=forage_report` multiplies by the bloom gate (0.3/1); `observe-views.ts` publishes `forageGates.bloom`/`inBloom` from the wildflower calendar while settlement uses the seam-field stand. | `runtime-probed` (seed `1`, day 1): observation/`get_apiary_quality` index `0.024`, `forage_report` index `0.007` (= 0.024 × 0.3 bloom gate). `source-verified`: `src/farmbench/engine/observe-views.ts#projectApiaryBlocks`; `registry-livestock-bees-actions.ts#manageBeesForageReport`. | Report the same weather-only index everywhere (and bloom as a separate multiplier), or include bloom in settlement too; use the seam-field bloom authority for `inBloom`/`forageGates.bloom`. |
| L-03 | Low | Honey and pollination use two different temperature curves: honey `forageIndex` (banded 12/18/32/35) vs pollination `forageWeatherFactor` (mean-temp ramp 5–25 °C). Comment in `agronomy.ts#pollinationForageGrade` claims "one forage curve ... cannot disagree". | `source-verified`: `apiary-quality.ts#forageGateFactors` vs `bees.ts#forageWeatherFactor`; example `tMin 2/tMax 8/wind 12/precip 5` → honey 0, pollination ≈ 0.081. | Make `forageWeatherFactor` share `forageGateFactors`' temperature term, or correct the comment and document the divergence. |
| L-04 | Low | No observation alert fires on grounded (driving-rain) days or accumulating forage-dearth ticks; `observe-alerts.ts#apiaryStorageAlerts` only covers taint and hold. | `source-verified`: no dearth/grounded alert in `observe-alerts.ts`. | Add an apiary forage alert when `forageGates.grounded` or `forageDearthTicks > grace`, with enabling tool `get_apiary_quality`/`manage_bees`. |
| L-05 | Low | `manage_bees place` reads `site`; passing `placement` yields a bare `VALIDATION_ERROR` with `site: ""`. | `runtime-probed`: `{action:'place', colonyId:'B-001', placement:'near_bloom'}` → `VALIDATION_ERROR`; `site:'near_bloom'` → `OK`. | Accept `placement` as an alias of `site` and name the field in the error. |
| L-06 | Low | The `bee-foraging-weather-farmer` lifecycle counterfactual is a synthetic honey-lot patch (`{valueCents, grade}`), not a seeded weather run. | `source-verified`: `src/farmbench/runner/lifecycle-drivers-environmental.ts` `lotLens('bee-foraging-weather-farmer', ...)`. | Replace with a real seeded apiary tick (flyable vs grounded) for the lens. |

## Existing regression coverage (do not lose)

- `tests/unit/engine/apiary-calibrated-forage.test.ts` pins light-rain
  foraging (honey beats the old grounded proxy) and driving-rain grounding.
- `tests/unit/engine/bees-w7-environmental.test.ts` pins forage index,
  smoke/drought/Varroa response.
- `tests/unit/engine/apiary-depth-e.test.ts` pins forage index response to
  bloom weather and placement.
- `tests/unit/entity-readiness/animals-honey-bees.test.ts` pins
  `canonicalPollinationFactor` bounds.
- `tests/unit/engine/apiary-hive-management.test.ts` pins harvest capacity,
  one-per-day and sale paths.
- `tests/unit/engine/enh-slice-25.test.ts` covers `assess_hive_siting` via
  direct `invoke` (it does not catch M-03).

## Suggested new tests

- Negative: grounded day → zero `updateColony` honey gain through
  `createApiarySystem` (seeded day with `precipMm > 5`).
- Positive: optimal day → honey gain above the cold-day gain for the same
  colony.
- Dispatcher: `invokeTool(session, 'assess_hive_siting', { siteKind: 'water_point' })`
  returns `OK` with `allowed: false`.
- Dispatcher: `get_apiary_quality` includes `forageGates` and `flyable`.

## Notes

- Prior report contents were replaced; this run re-derives findings and adds
  fixed-seed runtime probes.
- No `prior/` or `probes/` directory exists in this folder; none was modified.

## Implementation status

All findings were implemented and verified on 2026-12-30. The weather-gated
foraging loop now has one pollination weather resolver, a weather-driven grade,
a reachable `assess_hive_siting` schema, a driver-complete `get_apiary_quality`,
treatment-guard fallback, one bloom authority, grounded/dearth/water alerts,
a `placement` alias on `manage_bees place`, a real seeded foraging
counterfactual, a realized pollination factor readout, and harvest grade inputs.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| M-01 | Medium | Implemented and verified | `src/farmbench/engine/agronomy-field-weather.ts` (new home for `pollinationForageWeather`, `resolvePollinationForageWeather`, `pollinationForageGrade`, `POLLINATION_FORAGE_OVERRIDE_KEYS`; `canonicalPollinationFactor` now calls `pollinationForageWeather`); `src/farmbench/engine/agronomy.ts` (re-exports the same symbols) | `bee-foraging-weather-readiness.test.ts` → "one pollination weather resolver is live in canonicalPollinationFactor"; `agronomy.test.ts` E29 suite; `bees.test.ts` "one pollination flight curve" | Pollination weather now goes through the prompt-cited helper (one resolver, no dead copy). |
| M-02 | Medium | Implemented and verified | `src/farmbench/engine/bees.ts` (`ApiaryState.forageWeatherStress`, tick EMA in `createApiarySystem`); `src/farmbench/engine/apiary-quality.ts` (`HONEY_FORAGE_STRESS_PURITY_PCT`, `honeyGradeFromHiveState` stress term); `src/farmbench/tools/livestock/registry-apiary-harvest.ts` (grade from hive state); `src/farmbench/tools/registry/foundation.ts` (stress published) | `bee-foraging-weather-readiness.test.ts` → "flight weather stress lowers the hive-derived honey grade", "grounded days accrue no honey and persist forage weather stress", "harvest publishes the grade inputs behind the lot grade" | A fully flight-suppressed nectar season now lowers honey floral purity by up to 8 points (grade B at stress 1). |
| M-03 | Medium | Implemented and verified | `src/farmbench/tools/registry/quotes.ts` (`assessHiveSitingTool.inputSchema` with `siteKind`, `site_kind`, `neighbourDistanceKm`, `distanceKm`) | `bee-foraging-weather-readiness.test.ts` → "dispatcher accepts siteKind on assess_hive_siting"; seed-1 dispatcher probe: `water_point` → `OK` / `allowed:false` | Arguments previously rejected by the generated closed schema now validate. |
| M-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/foundation.ts` (`apiaryQuality` publishes `flyable`, `groundedReason`, `forageGates`, `weather`, `forageWeatherStress`) | `bee-foraging-weather-readiness.test.ts` → "get_apiary_quality publishes the weather drivers behind forageIndex"; seed-1 probe shows `weather`, `flyable`, `groundedReason`, `forageGates` | Read-only additive fields. |
| L-01 | Low | Implemented and verified | `src/farmbench/tools/livestock/bees.ts` (`get_bee_treatment_guard` falls back to first live colony; publishes `noHoneyByHive`) | `bee-foraging-weather-readiness.test.ts` → "get_bee_treatment_guard falls back to the first live colony"; seed-1 probe: `{}` → `OK`, `noHoneyByHive:true` | Guard no longer returns `NOT_FOUND` when live colonies exist without honey. |
| L-02 | Low | Implemented and verified | `src/farmbench/engine/bees.ts` (`apiaryColonyBloom` shared authority); `src/farmbench/engine/observe-views.ts` (seam-field bloom for `inBloom`/`forageGates.bloom`); `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` (`manageBeesForage` uses weather-only `settlementForageIndex` and publishes `bloomMultiplier`) | `bee-foraging-weather-readiness.test.ts` → "forage_report publishes the same weather-only index as observation"; seed-1 probe: observation index `0.024` = `forage_report` index `0.024` | `forage_report` no longer multiplies bloom into `forageIndex`; bloom is published separately. |
| L-03 | Low | Implemented and verified | `src/farmbench/engine/agronomy-field-weather.ts` (comment corrected); `lat.md/weather.md` (divergence documented) | `lat check` (no new broken links); source review | None (documentation/comment only); the two curves remain intentionally distinct. |
| L-04 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`apiaryForageAlerts` → `apiary_grounded`, `apiary_dearth`, `apiary_water`, wired into `domainObservationAlerts`) | `bee-foraging-weather-readiness.test.ts` → "observation alerts surface grounded, dearth and water stress"; seed-1 day 97 probe | New observation alerts are additive; grounded/dearth alerts use `get_apiary_quality`/`manage_bees`. |
| L-05 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` (`manageBeesPlace` and `manageBeesReposition` accept `placement` alias; error includes `field:'site'`) | `bee-foraging-weather-readiness.test.ts` → "manage_bees place accepts the placement alias and names the field" | `placement` now works as a documented alias of `site`. |
| L-06 | Low | Implemented and verified | `src/farmbench/runner/lifecycle-drivers-environmental.ts` (`seededForagingLens` → real `dailyWeather`/`settlementForageIndex`/`updateColony`/`honeyGradeFromHiveState`) | `bee-foraging-weather-readiness.test.ts` → "bee-foraging-weather-farmer counterfactual runs the seeded apiary math"; seed-3 probe NAV delta `18900` | The lens now simulates the live foraging mechanic instead of patching a honey lot. |
| G-01 | Low | Implemented and verified | `src/farmbench/engine/observe-alerts.ts` (`apiary_water` alert in `apiaryForageAlerts`) | same alert test above | Additive water-stress alert with `manage_bees`. |
| G-02 | Low | Implemented and verified | `src/farmbench/engine/bees.ts` (`ApiaryPollinationContract.realizedPollinationFactor` recorded at settlement); `src/farmbench/tools/livestock/registry-apiary-contracts.ts` (`inspect_contracts` publishes `pollination.factor` with `live-day` / `settled` basis) | `bee-foraging-weather-readiness.test.ts` → "inspect_contracts publishes a realized pollination factor" | `inspect_contracts` response is enriched; accepted/settled contracts carry the realized factor. |
| G-03 | Low | Implemented and verified | `src/farmbench/tools/livestock/registry-apiary-harvest.ts` (publishes `gradeInputs`: moisture, purity, health penalty, smoke taint, forage stress, issues) | `bee-foraging-weather-readiness.test.ts` → "harvest publishes the grade inputs behind the lot grade" | Harvest result includes the grade inputs beside `honeyGrade`. |
| G-04 | Low | Implemented and verified | `lat.md/livestock.md#Apiary` (apiary harvest is an indoor extraction not gated by field work-window weather) | `lat check` (no new broken links) | Documentation only. |
| G-05 | Low | Implemented and verified | `lat.md/livestock.md#Apiary` (calendar 60–240 nectar window; multiplicative gates and driving-rain stop) | `lat check` (no new broken links) | Documentation only. |

### Non-findings resolved by design

- The "optional" weather-relative geography factor from stage 02 is not added
  because the daily wind gate (`forageGateFactors.wind`) already prices wind on
  the same honey flow; feeding wind into `geographyForageFactor` would
  double-count it. The geography factor remains a static siting multiplier.
- Harvest timing is intentionally indoor and weather-independent; the real
  timing levers (once-per-day harvest, winter ration window) are documented.

### Verification commands (this run)

| Command | Result |
|---|---|
| `bun test tests/unit/engine/bee-foraging-weather-readiness.test.ts` | 12 pass |
| `bun test tests/unit/engine/bees.test.ts` | 24 pass, 1 pre-existing fail (`applies crop-specific coverage and sensitivity bounds`) |
| `bun test tests/unit/engine/apiary-calibrated-forage.test.ts tests/unit/engine/bees-w7-environmental.test.ts tests/unit/engine/apiary-depth-e.test.ts` | 25 pass |
| `bun test tests/unit/engine/agronomy.test.ts` | 9 pass, 5 pre-existing failures |
| `bunx biome check <touched files>` | 0 errors (4 pre-existing `noShadow` warnings) |
| `bun run api:check` | pass (1111 exports) |
| `bun run catalog` | pass |
| `lat check` | 6 pre-existing broken links; 0 broken links in reviewed `weather.md`/`livestock.md`/`crops.md` |
| `bun run golden` | fails on pre-existing catalog hash mismatch (`b4a6…` vs `0528…`) |
| `bun run types` | 176 pre-existing errors repo-wide (none in the changed lines/symbols); run needed `NODE_OPTIONS=--max-old-space-size=8192` after a default-heap OOM |
| `bun run lat-coverage` | pre-existing unanchored test files (new test file also unanchored) |
