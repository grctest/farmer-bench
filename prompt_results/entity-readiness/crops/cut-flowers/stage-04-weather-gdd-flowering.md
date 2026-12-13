# Stage 4 — Weather, Celsius GDD and the flowering gate

**Stage question:** Is GDD Celsius with a per-cut target, is Fahrenheit scaled ×1.8, and is reaching `flowering` what unlocks a cut?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial (rain not priced) | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Partial | source-verified |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| GDD is Celsius | `src/farmbench/engine/phenology.ts#gddForDay`; `lat.md/core-primitives.md` unit convention | source-verified | confirmed |
| °F input scales ×1.8, never ±32 | `src/farmbench/catalog/crops.ts#assertCanonicalGddUnits` (doc) | source-verified | confirmed |
| Base 5 / upper 30 / 650 per cut consumed by the stand | `cut_flowers.json`; `createCropStand` input | source-verified | confirmed |
| Cut gate requires stage `flowering` | `src/farmbench/engine/flower-contract.ts#flowerHarvestReady` (`input.stage === 'flowering'`), delegated by `src/farmbench/engine/phenology.ts#flowerStandHarvestReady` | source-verified | confirmed |
| Cut gate requires an open catalog window and cuts remaining | `#flowerHarvestReady` (`cutsThisYear < expectedCutsPerYear`, `flowerCutWindowAllows`) | source-verified | confirmed |
| Completion re-checks the gate | `src/farmbench/engine/crop-completion.ts#applyFlowerHarvestCompletion` | source-verified | confirmed |
| Flowering forecast published | `get_field_status.predictedFloweringDay`, `floweringProjection` (advisory, fixed GDD/day) | source-verified | confirmed |
| Flowering heat reaches quality | `src/farmbench/engine/crop-kill-gates.ts#evaluateCropKillGates` (`floweringHeatFactor`) → `src/farmbench/engine/agronomy.ts` thermalQuality (~1983) | source-verified | confirmed |
| Heat rule for cut_flowers exists | `src/farmbench/engine/timing-curves.ts#FLOWERING_HEAT_RULES.cut_flowers` (30 °C, 2–4%/day) | source-verified | confirmed |
| Rain on open blooms reaches the grade | `applyFlowerHarvestCompletion` passes `rainDamagePct: 0`; `evaluateFlowerQuality` has no rain input | source-verified | **CF-03 (Medium)** |
| Crusting / waterlogging / ET deficit | `timing-curves.ts#crustingEmergenceLossFraction`; `yield.ts#WATER_STRESS_KY` | source-verified | confirmed |

## Trace

Daily weather → Celsius GDD (base 5, upper 30) → stand gddAccrued → `stageForStandGdd` reaches `flowering` at the stage fraction → `flowerHarvestReady` requires `flowering` + open window + cuts remaining → `harvest_field` books the cut. Heat during flowering is folded into thermal quality through `floweringHeatFactor` and therefore into `cumulativeQuality` and the eventual grade. Rain is not.

## Gaps

- CF-03: rain damage is hardcoded zero (Medium). No runtime probe.
