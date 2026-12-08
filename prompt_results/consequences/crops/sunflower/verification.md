# Verification — sunflower

## Verified (source-verified)

- Catalog values in `sunflower.json` (GDD 6.7/38/1200, 2,200 lb/ac, 25¢/lb, flags,
  water peak `seed fill`, pollination `fs25_boosted`).
- Ky `{ overall: 0.85, flowering: 1.15 }` and stage map (`yield.ts:203`, `:266`).
- Hive requirement/sensitivity (`bees.ts:629`, `:650`, `:655`).
- Sclerotinia timing grade (`crop-quality.ts:2050`) consumed at harvest
  (`crop-completion-harvest.ts:1064`).
- Oilseed grain-handling profile and lb↔bu Night shrink conversion (`drying.ts:392`).
- Settlement gate and ticket arithmetic (`market-sale-paths.ts:474`, `elevator.ts:916`).

## Not verified

- Runtime behaviour is **not re-probed**.
- Specialty contract outlets, bird-damage caller, harvest horizon and 365/730-day rollover.
- Exact tool schemas.

## Queries used

`rg` over `src/farmbench` for: `sunflower`, `WATER_STRESS_KY`, `waterStressStageFor`,
`pollinationSensitivity`, `sclerotiniaTimingGrade`, `sclerotiniaDiseasePressure`,
`grainNightShrinkLoss`, `settledLotPriceCents`, `buildSettlementTicket`.

## Evidence-class summary

source-verified (code + catalog); committed-artifact (catalog thresholds); runtime-probed: none;
historical: none relied upon.

## Enhancement pass

Re-verified in current source (read/grep only, no bun/harness/provider/lat CLI, no dispatcher probe):

- `yield.ts:195-217`, `:249-291`; `sunflower.json:70` - Ky table and stage map still leave `seed fill`
  unmapped (U1).
- `elevator.ts:916-920`, `:1034-1073` - settlement ticket parameter names and unit-unchanged pass-through (U2).
- `bees.ts:611-623`, `:655-657`, `:690-709` - advisory vs live pollination sensitivity (U3).
- `registry-work-order-harvest.ts:260-265`; `scheduler/index.ts:1055-1091`; `crop-zone-commit.ts:488-500`;
  `crop-zones.ts:991-1142`; `scenario.ts:724-745`; `run-config.ts:89-93` - zoned harvest is the default and
  bypasses whole-field sunflower settlement (NEW-01).

Could not be settled from source: realised price and pollination effect (needs-runtime). Evidence
classes for this pass: source-verified; runtime-probed none; historical none.


## Fixed identity

seed 1, ruleset `standard`, opening scenario "standard diversified farm", observability `full`,
livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`,
horizon 365 days (730 for year-boundary claims), `realism_v1` for pollination/head-rot seams.
