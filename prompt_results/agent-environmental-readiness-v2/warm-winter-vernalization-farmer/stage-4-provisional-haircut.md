# Stage 4 - Provisional haircut

Question: does the planting-window winter-survival/vernalization haircut reach yield potential and final grade, or is it published but uncalled?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Winter-wheat planting window published | Yes, Sep 1-20 optimum, late tiers | `src/farmbench/engine/timing-curves.ts:326-328,381-389` | source-verified |
| Haircut described as "late vernalization/winter-survival" | Yes in the comment | `src/farmbench/engine/timing-curves.ts:327` | source-verified |
| Late-planting factor is live at planting | Yes, via `calibratedPlantingYieldFactor` in planting completion | `src/farmbench/engine/crop-completion.ts`; `lat.md/crops.md:41-49` | source-verified / committed-artifact |
| Haircut reads accumulated chilling or a warm-winter signal | **No**: it is calendar-only (days past the optimum) | `src/farmbench/engine/timing-curves.ts:381-389` | source-verified |
| Post-winter survival factor for an annual stand | Not found; `winterInjuryStampedField` is a perennial-block path | `src/farmbench/engine/agronomy.ts:1310-1320`; `src/farmbench/engine/perennial-blocks.ts:672` | source-verified |
| Final-planting void applied | Yes, separately by settlement | `src/farmbench/engine/timing-curves.ts:328` | source-verified |
| Grade path | Harvest grade reads stand quality; a stalled stand never reaches harvest | `src/farmbench/tools/registry-work-order-harvest.ts:270-289` | source-verified |

## Per-stage trace

- **Tool / schema:** `plant_field` / planting work order.
- **Registration / availability:** planting tools (`src/farmbench/tools/registry/field-work.ts`).
- **Handler:** `applyPlantCompletion` (`src/farmbench/engine/crop-completion.ts`).
- **Engine mutation:** planting fitness product on the stand.
- **Scheduler / Night caller:** planting settlement.
- **Persisted state / invariants:** stand fitness terms.
- **Observation / alert:** planting response coverage/fitness.
- **Ledger / NAV:** seed and planting costs.
- **Source symbol:** `CALIBRATED_PLANTING_WINDOWS` (`timing-curves.ts:334`), `calibratedPlantingYieldFactor` (`timing-curves.ts`).
- **Evidence class:** source-verified / committed-artifact.

## What works

Late winter-wheat planting is genuinely penalized through the calibrated tiers, and the day-290 void is applied. The penalty is part of the planting-fitness product that reaches yield.

## What is broken or missing

- The "winter-survival/vernalization haircut" is only a late-planting calendar slope. It never consults the warm-winter chilling shortfall, and there is no post-winter survival or grade haircut for an annual winter stand. A warm winter that fails vernalization gets no haircut at all; it gets a stage stall (stage 3).
- The comment claims a vernalization basis that the code does not implement, which is misleading for an agent reading docs.

## Fixes

- Add an explicit end-of-winter stand-survival factor derived from `vernalizationProgress` (and frost injury) into the same planting-fitness product, or rename the comment to say the haircut is late-planting only.
- Disclose the factor's actual basis in the planting response.
