# Stage 2 - Housing and siting: best and worst

**Verdict: Partially functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Housing cap | `HERD_HOUSING_CAPS.broiler = 2500` (`src/farmbench/engine/livestock-constants.ts`), consumed by `placeChicks`, the tick, welfare and husbandry | source-verified |
| Structure capacity | `src/farmbench/engine/housing.ts#checkHousingCapacity` called from `buyLivestock` and `placeChicks` | source-verified |
| Housing guide | `HOUSING_GUIDE_MATRIX` (`housing.ts`); the range premium row exists for poultry housing kinds | source-verified |
| No range egg premium for broilers | `eggHousingPremiumMultiplier` early-returns 1 unless `herd.speciesId === 'layer'` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`) | source-verified |
| Bedding state | `src/farmbench/engine/care.ts#careStatus` + `beddingStalenessPenaltyPerDay` consumed by `finalizeHerdTick` (`src/farmbench/engine/livestock-tick.ts`) and welfare | source-verified |
| Predation | `src/farmbench/engine/predation.ts#predationRisk`; `advancePredationNight` in the Night pass | source-verified |

## Findings

None new. The housing guide advertises the egg premium only on the layer sale path, so no broiler drift. Stale bedding is a tick-consumed condition penalty, not a notice.
