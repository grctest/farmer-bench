# 04 — Provisional haircut (does the planting-window / vernalization haircut reach yield and grade?)

**Question.** Does the planting-window winter-survival/vernalization haircut
reach yield potential and final grade, or is it published but uncalled?

**Evidence class:** `runtime-probed` (seed 1), `source-verified`, `doc-verified`.

## What exists

There is **no** separate "winter-survival haircut" function in the engine. Winter
crop risk is priced by two live mechanisms:

1. **Planting-window (late-sowing) yield factor** —
   `CALIBRATED_PLANTING_WINDOWS.winter_wheat`
   ([timing-curves.ts](/workspace/farmer-bench/src/farmbench/engine/timing-curves.ts:309)):
   optimal DOY 244–263, late tiers 264–275 at 0.5 %/day and 276+ at 1 %/day,
   plus a 4 °C minimum soil gate. `calibratedPlantingYieldFactor` computes the
   factor ([timing-curves.ts](/workspace/farmer-bench/src/farmbench/engine/timing-curves.ts:402))
   and it **is called** on planting settlement
   (`applyPlantCompletion` → `plantingFitness` →
   `yieldPotential`, [crop-completion.ts](/workspace/farmer-bench/src/farmbench/engine/crop-completion.ts:851),
   [crop-completion.ts](/workspace/farmer-bench/src/farmbench/engine/crop-completion.ts:1057)).
   A sowing after the published final planting date (`finalPlantingDay: 290`)
   additionally takes `FINAL_PLANTING_VOID_FACTOR = 0.7` through
   `lateInsuranceFactor`.
2. **Vernalization gate** — `effectiveGddForDay`/`stageForStandGdd`
   (see 03-development-gate): chilling shortfall stalls stage and harvest.

## Probe results (seed 1)

Published planting-window factor:

| Jan DOY | Run day | Factor |
|---:|---:|---:|
| 250 | 191 | 1.0 |
| 263 | 204 | 1.0 |
| 264 | 205 | 0.995 |
| 275 | 216 | 0.94 |
| 276 | 217 | 0.93 |
| 290 | 231 | 0.79 |
| 309 | 250 | 0.60 |

Real planting through the public dispatcher, same seed, two dates:

| | sown at DOY 250 (run day 191) | sown at DOY 309 (run day 250) |
|---|---:|---:|
| `plant_field` | OK | OK |
| `plantingFitness` (zone stand) | 0.994 | 0.72 |
| `yieldPotentialPerAcre` Z-01 | 64.922 | 47.026 |
| `yieldPotentialPerAcre` Z-02 | 49.984 | 36.206 |

So the planting-window haircut **does reach yield potential** and therefore the
standing crop's valuation and the eventual lot quantity.

## What does not reach grade

- `harvestGrade(moisturePct, testWeightLbPerBu, ...)` takes only moisture and
  test weight ([harvest.ts](/workspace/farmer-bench/src/farmbench/engine/harvest.ts:280));
  `plantingFitness` and `vernalizationHours` are never inputs. Probe:
  `harvestGrade(12.5, 60) → 'US No. 1'`, `(12.5, 50) → 'light test weight'`,
  `(20, 60) → 'high moisture'`.
- A short-chilled stand does not get a grade penalty; it is prevented from
  reaching maturity at all (stage hold), and the harvest is then refused.

## What is broken or missing

- **F-02 (High):** the harvest end of the haircut cannot be observed in a
  365-day run. A mature winter-wheat zone at year 0 day 250 returns
  `OUTSIDE_HARVEST_WINDOW` with `requiredHorizonDays: 730`, window
  `{ startDay: 127, endDay: 507 }` and reason
  `"year-offset harvest is unreachable in a 365-day run"`
  ([harvest-gates.ts](/workspace/farmer-bench/src/farmbench/tools/harvest-gates.ts:59)).
  At `yearIndex: 1`, day 192 the same call books `WO-002` (OK). The 365-day score
  therefore never sees a winter-wheat yield or grade.
- **F-06 (Medium):** even outside the horizon, the winter/vernalization haircut
  never reaches the final grade (yield-only). If a grade dock is intended for a
  chilling-short or late-sown stand, no helper passes it to `harvestGrade` or
  `harvestQualityOverlay`.
- **F-04 (Medium, repeated):** the late-planting hedge is not visible pre-plant
  in `get_crop_guide` (only `vernalizationIncluded` is shown).

## Fix

- If a 365-day winter-wheat cycle is intended, add a same-year winter-wheat
  completion path (e.g. an April-sown spring-wheat variant) or publish the
  `OUTSIDE_HARVEST_WINDOW` horizon at planting (`plant_field` refuses winter
  wheat with `enablingTool: 'season --days 730'`).
- If a grade dock is intended for a chilled-short / late-sown stand, feed
  `plantingFitness` or a vernalization-completion factor into the harvest quality
  overlay; otherwise document that the planting-window haircut is yield-only.

## Evidence

- Probe: [`probes/probe-04-window-haircut.seed1.ts`](probes/probe-04-window-haircut.seed1.ts)
  → [`probes/probe-04-window-haircut.seed1.out`](probes/probe-04-window-haircut.seed1.out).
- Source: `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS`,
  `#calibratedPlantingYieldFactor`; `crop-completion.ts` (plantingFitness /
  yieldPotentialPerAcre); `harvest.ts#harvestGrade`;
  `harvest-gates.ts#harvestWindowBlock`; `registry-work-order-harvest.ts`.
- Docs: `lat.md/crops.md#Planting timing and weather losses`,
  `lat.md/crops.md#Yield and harvest`.
