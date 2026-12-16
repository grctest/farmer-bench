# Verification - layer hens and eggs

## Run identity

Seed `1`; ruleset `standard` per prompt (source note: `resolveRunConfig` resolves `realism_v1`;
natural HPAI draw only under `realism_v1`); observability `full`; detail `herd`; perturbation
`baseline`; difficulty `standard`; stance `pragmatist`; horizon 365 (730 carry-over). No runtime
probe authorized.

## Design library read in this session

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-catalog.md`,
`lat.md/tools.md`, `lat.md/tool-plumbing.md`, `lat.md/tool-domains.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/enterprise-economics.md`,
`lat.md/environmental-systems.md`, root `README.md`, `CHANGELOG.md` (committed-artifact).

## Source-derived checks

- `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `#performSpeciesChore`,
  `#advanceSpeciesChoresNight`, `#guardianWalkReduction`, `#floorEggNightPatch`,
  `EGG_SAFE_STORAGE_TEMP_C`/`EGG_WARM_HAIRCUT_DAYS`/`EGG_WARM_SPOIL_DAYS`/`EGG_STALE_DAYS`.
- `src/farmbench/engine/poultry.ts#advanceLayerProgramNight`, `#layerProductionFactor`,
  `#floorEggDegradationFor`, `#broodinessSuppressionFor`, `#collectableEggUnits`,
  `#startForcedMolt`, `#poultryAlerts`, `#poultryNextActions`.
- `src/farmbench/engine/food-safety.ts#eggLotContaminationShare`, `#disposeContaminatedEggs`.
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggShellQualityMultiplier`,
  `#eggHousingPremiumMultiplier`, `#eggLotShellMultiplier`.
- `src/farmbench/engine/automation-effects.ts` egg-lot storageQuality writer.
- `src/farmbench/catalog/data/animals/animals.json` `layer` row (committed-artifact).

## Replay / year-boundary assertions

- Litter, disease, quarantine, molt/light state and egg-lot grades are not cleared at day 365.
- Contamination stamps travel with lots; re-grading cannot upgrade.
- Warm-storage branch requires a `holdingTempC` stamp that farm egg-lot writers do not produce.

## Explicit non-re-probed statement

No tests, lint, typecheck, `lat check`, full checks, provider run or dispatcher probe were run.
