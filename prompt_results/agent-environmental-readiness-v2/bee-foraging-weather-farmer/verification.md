# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree,
including fixed-seed (`1`) runtime probes of the engine and dispatcher.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Production callers / occurrences |
|---|---|---|---|---|
| `src/farmbench/engine/apiary-quality.ts#forageIndex` | yes | yes | yes | 25 |
| `src/farmbench/engine/apiary-quality.ts#FORAGE_MIN_BLOOM_TEMP_C` | yes | yes | yes | 4 |
| `src/farmbench/engine/apiary-quality.ts#FORAGE_MAX_BLOOM_TEMP_C` | yes | yes | yes | 3 |
| `src/farmbench/engine/apiary-quality.ts#FORAGE_OPTIMAL_MAX_TEMP_C` | yes | yes | yes | 3 |
| `src/farmbench/engine/bees.ts#createApiarySystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/bees.ts#updateColony` | yes | yes | yes | 6 |
| `src/farmbench/engine/bees.ts#forageWeatherFactor` | yes | yes | yes | 5 |
| `src/farmbench/engine/agronomy.ts#pollinationForageWeather` | yes | yes | yes | 1 (declaration only; dead in `src/`) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | 2 |
| `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement` | yes | yes | yes | 5 |

## Source files cited

- `src/farmbench/engine/agronomy-field-weather.ts` — present
- `src/farmbench/engine/agronomy.ts` — present
- `src/farmbench/engine/apiary-quality.ts` — present
- `src/farmbench/engine/apiary-harvest-capacity.ts` — present
- `src/farmbench/engine/bees.ts` — present
- `src/farmbench/engine/bees-winter-storage.ts` — present
- `src/farmbench/engine/crop-completion-harvest.ts` — present
- `src/farmbench/engine/observe-alerts.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/phenology.ts` — present
- `src/farmbench/tools/registry/foundation.ts` — present
- `src/farmbench/tools/livestock/bees.ts` — present
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` — present
- `src/farmbench/tools/registry/quotes.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present (no `assess_hive_siting` entry)

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/weather.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/precision-agronomy.md` | yes |
| `lat.md/environmental-systems.md` | yes |

## Runtime probes (seed `1`)

Method: Bun scripts importing the current `src/` modules, run from the repo
root; no live model provider, no persistence.

1. **Season weather gate** (days 80–260): 181 days, 29 grounded, 108 optimal
   (index ≥ 0.75), 14 cold (`tMax < 12`), 0 hot (`tMax > 35`), 8 windy
   (`wind > 8`); mean index 0.663, min 0, max 1.
   - Examples: day 80 `tMax 23.8 / wind 4 / precip 0` → index 1; day 83
     `precip 7.6` → index 0; day 246 `tMax 9.2, tMin -1.8` → index 0.14.
2. **Full-year apiary tick** (2 established hives, 4 phases/day, days 1–365):
   - grounded in-season days: 6, **all gain 0**;
   - optimal days: mean gain 0.074 kg/day (top 0.097);
   - non-grounded days mean 0.031 kg/day;
   - max hive honey 6.03 kg at day 240, then winter ration drain
     `~0.148 kg/hive/day`.
3. **Placement**: to day 240, unplaced 12.06 kg vs `near_bloom` 13.87 kg
   (+15%).
4. **Water stress**: to day 240, unwatered 12.06 kg vs weekly
   `manage_bees action=water` 24.74 kg (~2.05×).
5. **Harvest / sale**: 13.87 kg → 30 lb lot, grade B, `valueCents 13500`;
   sale of 10 lb → 4500¢ cash. Separate A-grade 5 lb sale → 2500¢ cash.
6. **Dispatcher tool surface** (`createRun({seed:'1'})` + `createSession`):
   - `get_observation`: weather keys present; per-colony `forageGates` and
     `forageIndex` present.
   - `get_apiary_quality`: `forageIndex` present; **no** raw weather,
     `flyable`, `groundedReason`, or `forageGates`.
   - `manage_bees action=forage_report`: `weather`, `blooming`,
     `geographyFactor`, `forageIndex` present.
   - `manage_bees action=place` with `site:'near_bloom'`: OK,
     `placementFactor 1.15`; with `placement:'near_bloom'`: validation error.
   - `assess_hive_siting {}`: OK; `{ siteKind: 'water_point' }`:
     `VALIDATION_ERROR` (schema has no properties).
   - `get_bee_treatment_guard {}`: `NOT_FOUND` (no honey-bearing colony);
     `{ colonyId: 'B-001' }`: OK.

## Summary

- Anchors checked: 12
- Missing anchors: 0
- Dead-in-`src/` anchors: 1 (`pollinationForageWeather`)
- lat.md references unresolved: 0
- Runtime probes run: 6 (all seed `1`)

## Re-verification after implementation (2026-12-30)

All changes were re-checked against the current tree after implementation.

### Regression suite

- `bun test tests/unit/engine/bee-foraging-weather-readiness.test.ts --timeout 30000`
  → **12 pass / 0 fail** (41 assertions). Covers: live single pollination weather
  resolver; flight-stress honey grade; grounded-day zero honey + persisted stress;
  dispatcher `assess_hive_siting`; `get_apiary_quality` weather drivers;
  `get_bee_treatment_guard` fallback; `forage_report` index parity; grounded/
  dearth/water alerts; `place` alias; seeded foraging counterfactual;
  `inspect_contracts` pollination factor; harvest `gradeInputs`.

### Related existing suites

| Command | Result |
|---|---|
| `bun test tests/unit/engine/bees.test.ts --timeout 30000` | 24 pass, 1 pre-existing fail (`applies crop-specific coverage and sensitivity bounds`) |
| `bun test tests/unit/engine/apiary-calibrated-forage.test.ts tests/unit/engine/bees-w7-environmental.test.ts tests/unit/engine/apiary-depth-e.test.ts --timeout 30000` | 25 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-honey-bees.test.ts tests/unit/engine/apiary-hive-management.test.ts tests/unit/engine/enh-slice-25.test.ts tests/unit/engine/agent-readiness-v2-crossfile.test.ts tests/unit/entity-readiness/contractors-beekeeper-pollination-contract.test.ts --timeout 30000` | 82 pass, 3 pre-existing fails (`SP-4 pork`, `hive-move task shape`, `HB-11`) |
| `bun test tests/unit/engine/agronomy.test.ts --timeout 30000` | 9 pass, 5 pre-existing failures (same set as baseline: heat shatter + agronomy timeouts) |
| `bun test tests/unit/enabling-tool-integrity.test.ts` | 9 pass, 1 pre-existing fail (`get_apiary_status` unknown tool) |

### Repo checks

| Command | Result |
|---|---|
| `bunx biome check <14 touched files>` | 0 errors; 4 pre-existing `noShadow` warnings |
| `bun run api:check` | pass — "public API manifest matches 1111 exports" |
| `bun run catalog` | pass — catalog hash `052868…` |
| `lat check` | 6 pre-existing broken links (validity gates / hmm / lat.md); 0 broken links in `weather.md`, `livestock.md`, `crops.md` (the `POLLINATION_FORAGE_OVERRIDE_KEYS` link was repointed to `agronomy-field-weather.ts`) |
| `bun run golden` | fails on pre-existing catalog hash mismatch (golden `b4a6…` vs repo `0528…`) |
| `bun run lat-coverage` | pre-existing unanchored-test count; new test file is also unanchored |
| `bun run types` (`tsc --noEmit`, default 4 GB heap) | OOM-aborted at ~4 GB; re-run with `NODE_OPTIONS=--max-old-space-size=8192` completed in ~20 min with `TSC_EXIT=2` and 176 pre-existing errors (e.g. `observe-alerts.ts` perennial fields, `observe-views.ts` certification/honeyCapacity). None of the 176 are in the changed lines/symbols; after fixing one `toBe` overload in the new test file, a targeted `tsc --ignoreConfig` over `bee-foraging-weather-readiness.test.ts` reported zero diagnostics for that file |

### Runtime probes (post-implementation)

- Seed 1 `get_apiary_quality` now includes `flyable:true`, `groundedReason:null`,
  `forageGates {temperature:0.2, wind:0.2, rain:0.84, frost:0.7, bloom:1, smoke:1, drought:1}`,
  `weather {tMaxC:11.6, tMinC:-1.3, windMs:11.1, precipMm:0.8}`, `forageWeatherStress`.
- Seed 1 `assess_hive_siting {siteKind:'water_point'}` → `OK`, `allowed:false`;
  `{site_kind:'stock_route', distanceKm:0.2}` → `OK`, `allowed:false`, `neighbourDistanceKm:0.2`.
- Seed 1 `manage_bees forge_report` and `get_observation` both report
  `forageIndex: 0.024` on day 1; `forage_report` additionally reports
  `blooming:false`, `bloomMultiplier:0.55`.
- Seed 1 `get_bee_treatment_guard {}` → `OK`, `colonyId:'B-001'`, `noHoneyByHive:true`.
- Seed 1 `manage_bees place` with `placement:'near_bloom'` → `OK`, `site:'near_bloom'`,
  `placementFactor:1.15`.
- Seed 3 counterfactual `bee-foraging-weather-farmer`: careful NAV `22179600`
  vs control `22160700` (delta `18900`); careful honey `19.44 kg` vs control `0 kg`.
