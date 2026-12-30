# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree,
including fixed-seed (`1`) runtime probes of the engine and dispatcher.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/bees.ts#consumeColonyWater` | yes | yes | yes | 2 |
| `src/farmbench/engine/bees.ts#COLONY_WATER_L_PER_TICK` | yes | yes | yes | 6 |
| `src/farmbench/engine/bees.ts#COLONY_WATER_STRESS_HEALTH_PER_TICK` | yes | yes | yes | 2 |
| `src/farmbench/engine/bees.ts#COLONY_WATER_STRESS_NECTAR_FACTOR` | yes | yes | yes | 2 |
| `src/farmbench/engine/bees.ts#colonyWaterObservation` | yes | yes | yes | 7 |
| `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents` | yes | yes | yes | 5 |
| `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L` | yes | yes | yes | 2 |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | yes | 2 |
| `src/farmbench/engine/bees.ts#createApiarySystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/bees.ts#updateColony` | yes | yes | yes | 5 |
| `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` | yes | yes | yes | 9 |
| `src/farmbench/engine/apiary-quality.ts#droughtDesiccationFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/apiary-quality.ts#FORAGE_DEARTH_FLOOR` | yes | yes | yes | 6 |
| `src/farmbench/engine/apiary-gates.ts#FORAGE_DEARTH_GRACE_TICKS` | yes | yes | yes | 7 |
| `src/farmbench/engine/observe-views.ts#projectApiaryBlocks` | yes | yes | no (module-internal) | 2 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 45 |
| `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/foundation.ts#apiaryQuality` | yes | yes | no (module-internal) | 2 |

## Source files cited

- `src/farmbench/engine/bees.ts` — present
- `src/farmbench/engine/bees-winter-storage.ts` — present
- `src/farmbench/engine/apiary-quality.ts` — present
- `src/farmbench/engine/apiary-gates.ts` — present
- `src/farmbench/engine/apiary-harvest-capacity.ts` — present
- `src/farmbench/engine/water-rights.ts` — present
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/tools/livestock/apiary.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees.ts` — present
- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts` — present
- `src/farmbench/tools/livestock/registry-apiary-harvest.ts` — present
- `src/farmbench/tools/registry/foundation.ts` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/livestock.md#Apiary` | yes |
| `lat.md/livestock.md#Apiary#Winter ration and honey storage` | yes |
| `lat.md/livestock-systems.md#Species-specific husbandry` | yes |
| `lat.md/weather.md#Daily weather` | yes |
| `lat.md/enterprise-economics.md#Apiary quality` | yes |
| `README.md` | yes |

## Runtime probes (seed `1`)

Method: Bun scripts importing the current `src/` modules, run from the repo
root via the public dispatcher (`createRun` → `createSession` → `invokeTool`)
and the engine tick (`runTick` + `createApiarySystem`). No live model
provider, no persistence.

1. **Orientation** (`probes/probe-orientation.seed1.ts`)
   - fresh day 1: observation `waterL 4`, `waterStressed false`,
     `waterCapacityL 300`, `waterDrawLPerDay 4`, `waterCoverDays 1`,
     `waterHaulCostCents 592`, `forageGates.bloom 0.3`, `enablingTool null`;
     `get_apiary_quality` `waterL 4`, `enablingTool null`.
   - depleted day 2: observation `waterL 0`, `waterStressed true`,
     `enablingTool "manage_bees action=water"`; `get_apiary_quality`
     `waterStressed true`, `enablingTool null`.
   - day 230 medium drought: observation `forageGates.drought 0.125`,
     `bloom 0.3`, `forageIndex 0.904`; `get_apiary_quality`
     `droughtSeverity 0.7`; `inspect` `forageGates.bloom 1`, `forageDearth
     false`.
2. **Draw** (`probes/probe-draw.seed1.ts`)
   - pure helper: reserve 4→3, 1→0 (unstressed), 0→0 (`stressed`,
     `nectarFactor 0.5`, `healthLoss 0.5`).
   - dispatcher trace: tick 1 `waterL 3`, tick 2 `2`, tick 4 `0`; persisted on
     `state.apiary[0].colony.waterL`.
3. **Stress** (`probes/probe-stress.seed1.ts`)
   - 12 ticks medium drought: dry health 88 / honey 0.03059 kg; watered health
     92 / honey 0.04552 kg; `forageDearthTicks 12` (within grace).
   - 12 ticks no drought: dry 88 / 0.24468; watered 92 / 0.36419.
   - 40 ticks medium drought: dry 99.5 / 0.08616; watered 100 / 0.16096;
     `forageDearth true`.
4. **Refill** (`probes/probe-refill.seed1.ts`)
   - first 50 L haul: OK, `newWaterL 50`, `costCents 100`, cash −100¢; repeat
     same id → `ALREADY_APPLIED`; unique id → OK, `newWaterL 100`, −100¢;
     default id twice → OK then `ALREADY_APPLIED`.
   - near-full (290 L + 50 L): OK, `costCents 100`, `newWaterL 300`, 10 L
     accepted.
   - validation: `quantityL 0`/`301` → `VALIDATION_ERROR`; unknown colony →
     `NOT_FOUND`.
5. **Profit** (`probes/probe-profit.seed1.ts`)
   - window days 100–160 (240 ticks), medium drought, mean `tMaxC 31.8`,
     `tMinC 18.0`, `21.7 mm` rain.
   - dry: honey 0.41598 kg, health 99.5, colony value 19,589¢, NAV 22,186,289¢.
   - watered (300 L, 600¢): honey 0.82391 kg, health 100, colony value
     19,688¢, NAV 22,185,788¢; `delta honey +0.40793 kg`, `delta NAV −501¢`.
   - harvest: dry `INSUFFICIENT_INVENTORY`; watered 1 lb lot (`valueCents 500`,
     `extractionLabourCents 2168`); `sell_product` →
     `TRACEABILITY_INCOMPLETE`.

## Summary

- Anchors checked: 18
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported cited helpers: 2 (`projectApiaryBlocks`, `apiaryQuality`)
- lat.md references unresolved: 0
- Runtime probes run: 5 (all seed `1`)

## Post-implementation verification (2026-12-30)

Targeted commands run (no full-suite/repo-wide checks):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/hive-water-stress-forage-dearth.test.ts` | 6 pass, 0 fail (new regression file) |
| `bun test tests/unit/w3-apiary.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/bees-w7-environmental.test.ts tests/unit/engine/apiary-calibrated-forage.test.ts` | 19 pass, 0 fail |
| `bun test tests/unit/engine/apiary-depth-e.test.ts` | 6 pass, 0 fail |
| `bunx biome check` on all touched source files + new test | 0 errors (4 pre-existing warnings, 1 info) |
| `bun probes/probe-orientation.seed1.ts` | fresh `waterL 4` persisted, `waterDrawLPerDay 4`; day 230 `waterDrawLPerDay 5.36`, `forageIndex 0.113` (= 0.904 × 0.125), `forageGates.bloom 0.3`, `get_apiary_quality enablingTool "manage_bees action=water"` |
| `bun probes/probe-draw.seed1.ts` | establish `persistedWaterL 4`; pure helper reserve 1 → `waterL 0`, `stressed true`; tick draw tracks population/weather |
| `bun probes/probe-stress.seed1.ts` | 12 ticks dry 75.5 / 0.027 kg vs watered 92 / 0.053 kg; 40 ticks dry 61.5 / 0.085 kg vs watered 100 / 0.221 kg |
| `bun probes/probe-refill.seed1.ts` | 50 L haul → 50¢, `newWaterL 50.01`; replay `ALREADY_APPLIED`; near-full 50 L request → `acceptedL 10`, `costCents 10`, `newWaterL 300` |
| `bun probes/probe-profit.seed1.ts` | dry health 0 / value 0 vs watered health 96 / value 18,586; `delta NAV +18,290¢`; `waterSpendCents 296`; harvest `enablingTool "sell_product"`, `extractionLabourHours 0.5`, `extractionLabourCents 1084`; sale `OK` |

Unrelated pre-existing failures observed while running broader targeted files
(not touched by this lens): `tests/unit/backlog-r5-observe-views.test.ts`
field-stand GDD fixtures, `tests/unit/engine/bees.test.ts` drift health-math
expectation, `tests/unit/p2-environmental-observability.test.ts` vernalization,
and `tests/unit/agent-readiness-v2-crossfile.test.ts` `WATER_FROZEN`.


