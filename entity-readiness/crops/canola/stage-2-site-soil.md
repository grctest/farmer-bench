# Stage 2 — Site and soil: best and worst ground

Evaluates whether well-drained, trafficable ground and the rotation boundary are priced for canola, and whether a preceding soybean/alfalfa/cover mix wrongly credits it.

## Persona question

Does the agent see canola's ground suitability before committing, and is the explicit "no legume credit for canola" rule actually enforced at the live call site?

## Evidence matrix

| Material claim | Class | Source symbol(s) | Status |
|---|---|---|---|
| Soil class, pH, compaction, waterlogging, stone and trafficability feed yield/quality | source-verified | `engine/soil-grading.ts#soilClassYieldMultiplier:79`, `#soilGradingQualityFactor:323`; `engine/soil.ts#phQualityFactor:687`, `#isTrafficable:630`, `#soilTrafficabilityReason:462`; `engine/agronomy.ts:1301-1308` | Pass |
| Per-field rain/hail variation reaches the stand | source-verified | `engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil:69`, `engine/weather.ts#fieldWeather`, `hailSwathForDay` | Pass |
| Rotation interval 2 enforced; preceding canola raises pathogen pressure | source-verified | `engine/crop-quality.ts:528` (canola:2), `#rotationPathogenPressure:567`; `agronomy.ts:1314` | Pass |
| Preceding soybean/alfalfa/cover mix must NOT grant +2% quality or N credit to canola | source-verified | `engine/crop-quality.ts#refinedRotationQualityFactor:354-355` (`factor *= 1.02` on any legume predecessor, no successor gate), live at `agronomy.ts:1314` | **Fail (CAN-01)** |
| Stone load penalizes canola like other sensitive ground | source-verified | `soil-grading.ts#STONE_SENSITIVE_CROPS:173` lists only potato/sugar_beet; canola gets sensitivity 1 and no harvester-damage roll (`crop-completion.ts:915,1305`) | Partial (CAN-18) |
| No automatic legume N credit | source-verified | `crop-quality.ts` N credit only for cover termination (`crop-completion.ts:771`, canola `nitrogen_credit_lb_ac:null`); `nutrient-demand.ts#cropNitrogenFixationFraction:429` (canola 0); `nutrient-recommendations.ts#rotationNitrogenCredits:405` used only in observation (`registry/observe.ts:659`, `appliedToBand:false` :737) | Pass |
| Hives / pollination options visible | source-verified | `tools/livestock/registry-apiary-contracts.ts#pollinationOffers:43` gated on `pollinationSensitivity>0` (`engine/bees.ts:481`, canola 0.7 at :459) | Pass |

## Full trace

- **Public tool/action + schema:** `get_field_status` (`field_ids[]`, `include_zones`) publishes soil texture/pH/N/P/K, `soilClass`, `waterFilledPoreSpace`, `trafficabilityReason`, `stoneLoad`, `compaction`, `limeStatus`, rain last 24/48 h, `fieldHistory` (`observability.ts:250-324`). `get_crop_guide` publishes stage thresholds; `manage_bees action=offers` exposes pollination offers; `check_rotation`/`get_field_budget` read history-derived factors.
- **Registration/availability:** single registrations, `field_work`/`observe`/`livestock` domains; duplicate guard `tools/registry.ts:431-441`; `availableToolsForState:498`.
- **Handler:** `getFieldStatus` projects live field state; `manage_bees` builds offers from stands (`registry-apiary-contracts.ts:55-114`).
- **Engine mutation:** soil factors are consumed in the per-tick physical channel (`agronomy.ts:1096` `physicalQualityRaw * crustEmergenceFactor`, `:1301-1308` nutrient/thermal/management channels) and at harvest (`crop-completion.ts:489` `soilClassYieldMultiplier`, `:915-949` `soilGradingQualityFactor`). Rotation quality enters `managementQuality` at `agronomy.ts:1314` via `refinedRotationQualityFactor`.
- **Scheduler/Night caller:** agronomy system in `engine/systems.ts#createStandardSystems:177-183`, per tick via `engine/tick.ts#runTick:80`.
- **Persisted state + invariants:** `field.fieldHistory` appended by `withFieldHistory` at harvest (`crop-completion.ts:1286-1302`); `assertStateInvariants` (`engine/state/invariants.ts:89`) validates field/soil shape.
- **Observation/alert:** `soilTrafficabilityReason` and `trafficable` in `get_field_status`; `get_replant_advice` (`observability.ts:1305`) for stand concerns (canola unsupported — Stage 4/6).
- **Ledger/NAV settlement:** soil N/P/K quality enters graded lot value (`crop-completion.ts:1138-1147` `settledValueFactor`) → `settledLotPriceCents` → cash/NAV.
- **Exact symbols:** `engine/crop-quality.ts:354,528,567`; `engine/agronomy.ts:1314`; `engine/soil-grading.ts:79,323`; `engine/soil.ts:462,630,687`; `engine/crop-completion.ts:489,915,1286`; `engine/crop-zones.ts:152,981`; `engine/nutrient-recommendations.ts:405`.
- **Evidence class:** source-verified; no dispatcher probe.

## Seven gates

| Gate | Verdict | Why |
|---|---|---|
| Exposed | Pass | Soil/rotation reads and hive tool registered once. |
| Reachable | Pass | Reads phase-`*`; no hidden prerequisites. |
| Executed | Pass | Factors mutate persisted crop quality at tick/harvest. |
| Effective | **Fail** | Legume +2% quality is applied to canola despite the explicit exclusion (CAN-01); stone damage path excludes canola (CAN-18). |
| Observable/recoverable | Pass | Trafficability, pH, stone, compaction, history and hive offers published. |
| Settled/durable | Pass | Field history and graded lot value persist across ticks/years. |
| Repeatable/economical | Partial | Second season carries pathogen pressure, but the phantom +2% repeats each legume rotation. |

## Stage verdict

- Technical support: **Partial** — real soil physics; broken legume-credit boundary.
- Economic viability: **Not verifiable** — source-only; the +2% phantom bonus is a source-proven mispricing risk.
