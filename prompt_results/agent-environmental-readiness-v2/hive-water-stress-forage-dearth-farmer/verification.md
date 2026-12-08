# Verification

## Fixed setup

- Seed: `42`
- Ruleset: current single ruleset (`realism_v1`)
- Opening scenario: `standard diversified farm`
- Horizon: `365` days
- Runtime: **not re-probed**. No dispatcher probe, model provider, test suite, check chain or lat CLI was run.

## What was verified

- `consumeColonyWater` is called by the live apiary tick and its reduced reserve is written back before `updateColony` (`src/farmbench/engine/bees.ts:1209-1211`).
- `COLONY_WATER_L_PER_TICK` is 1, the implicit default is 4 L, water-stress nectar factor is 0.5 and health debit is 0.5 (`src/farmbench/engine/bees.ts:72-81`).
- `updateColony` grants `+1` health below the mite gate before the water/dearth post-pass (`src/farmbench/engine/bees.ts:440-445`, `1236-1258`).
- Dearth health loss is `FORAGE_DEARTH_HEALTH_PER_TICK * (1 - bloomMultiplier)` and `bloomMultiplier` defaults to 1 without a field seam (`src/farmbench/engine/bees.ts:1165-1196`, `1236-1246`).
- `colonyWaterObservation` is published on apiary rows with `waterL`, `waterStressed` and an enabling tool (`src/farmbench/engine/observe-views.ts:2815-2819`; `src/farmbench/tools/registry/foundation.ts:821-822`).
- `manage_bees action=water` posts a real utilities/cash cost, uses a once-key, and can be repeated with a distinct action id (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:470-532`).
- `beeChoreWorkerAvailable` ends with an unconditional `return true` (`src/farmbench/engine/labor-system.ts:183-192`).
- Apiary `valueCents` derives from hive value, population and health, and is summed into NAV (`src/farmbench/engine/bees.ts:1448-1454`; `src/farmbench/engine/scoring.ts:599-602`).

## What was not verified

- No 365-day run and no hot-dry versus watered counterfactual was executed.
- No honey-kg or colony-health delta is claimed as measured.
- No test or check chain was run, per the audit brief.

## rg queries used

- `consumeColonyWater|COLONY_WATER|colonyWaterObservation|colonyWaterHaulCostCents|WATER_HAUL_CENTS_PER_L|DROUGHT_DEARTH_SEVERITY|waterStressed|waterReserve|nectar`
- `withApiaryChoreCount|BEE_CHORE_HOURS|DIRECT_CHARGE_CHORE_ACTIONS|beeChoreBlocked`
- `colonyWaterObservation|waterL|waterStressed`
- `manageBeesWater|action: 'water'|case 'water'|waterStressed|colonyWaterHaulCostCents|quantityL`
- `export function forageIndex|FORAGE_DEARTH_FLOOR|droughtSeverity`
- `valueCents` scoped to `bees.ts`
- `interface ApiaryState`

## Evidence summary

- `source-verified`: 4 findings (1 High, 2 Medium, 1 Low).
- `committed-artifact`: not used.
- `runtime-probed`: none.
- `historical`: none.

## Evidence classes by stage

| Stage | Class |
|---|---|
| 1 Orientation | source-verified |
| 2 Draw | source-verified |
| 3 Stress | source-verified |
| 4 Refill | source-verified |
| 5 Profit | not verifiable; no runtime probe |

## Enhancement pass

Re-verified against current source (no runtime probe, no bash):

- `consumeColonyWater`, `colonyWaterObservation`, `COLONY_WATER_*`, `DROUGHT_DEARTH_SEVERITY`, `WATER_HAUL_CENTS_PER_L` - `src/farmbench/engine/bees.ts:72-154`.
- Water/dearth post-pass and `updateColony` recovery - `src/farmbench/engine/bees.ts:418-447`, `:1166-1258`.
- Apiary tick persistence of the reduced reserve - `src/farmbench/engine/bees.ts:1209-1211`.
- Water alert and observation publication - `bees.ts:865-874`; `observe-views.ts:2729`; `tools/registry/foundation.ts:780`, `:821-822`.
- Chore gate and labour accounting - `labor-system.ts:168-192`; `registry-livestock-bees-actions.ts:65-89`, `:433-521`; `registry-livestock-bees.ts:45-56`, `:63-105`.
- Dearth grace/health constants - `apiary-gates.ts:24-31`; `forageIndex` - `apiary-quality.ts:398-448`.

Could not be verified: the hot-dry versus watered honey/health delta (needs a seeded dispatcher run; runtime not re-probed).

Queries used (grep tool): `consumeColonyWater|COLONY_WATER|...`; `beeChoreWorkerAvailable|beeChoreBlocked|withApiaryChoreCount|BEE_CHORE_HOURS`; `PHASES_PER_DAY` scoped to `src/farmbench/core`.

Evidence-class summary: 5 source-verified findings (4 confirmed + 1 new); 0 committed-artifact; 0 runtime-probed; 0 historical.
