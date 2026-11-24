# Stage 3 — Ground truth (v4)

**Works.** `scout_field` publishes seeded ±12% noisy reads (`src/farmbench/tools/registry/field-work.ts:530-570`) and folds sensor/subscription multipliers into that noise. Nitrate credit is applied to soil N once per test id via `applyNutrientFlux` (`:785-815`, PA-14 FIXED). Precision-grid `soil_test` writes `Z-01`-style management zones plus prescriptions and calls `persistVariableRateToField` (`field-work.ts:810-885`).

**Broken.** Zone-scoped `soil_test` still validates `zoneId` only against `field.zones` (`:735-742`), so it rejects management-zone ids created by the same tool under `standard` (NEW-5). Scouting still ignores state climate: `createScoutingRecord` accepts `climate` (`src/farmbench/engine/scouting.ts:52,181`), but the only tool caller at `src/farmbench/tools/registry/info-economy.ts:592-600` omits it (PA-20).

**Fix.** Validate zones against `field.zones ?? field.managementZones`; pass `climate: state.climate` into `createScoutingRecord`. Source-verified, runtime not re-probed.
