# Stage 2 - Housing and siting: best and worst

**Verdict: Partially functional** (source-verified; not runtime-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Housing cap | `HERD_HOUSING_CAPS.layer = 1500` (`src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`), consumed by `placeChicks` (`src/farmbench/engine/poultry.ts#placeChicks`), the tick (`src/farmbench/engine/livestock-tick.ts` overstock/housing reads), welfare (`src/farmbench/engine/livestock-welfare.ts#herdWelfare`) and husbandry | source-verified |
| Structure capacity | `checkHousingCapacity` in `src/farmbench/engine/housing.ts#checkHousingCapacity`, called by `buyLivestock` and `placeChicks` | source-verified |
| Range premium | `src/farmbench/engine/housing.ts#eggPremiumMultiplierFor` returns 1.12 for `freerange`; consumed at sale by `src/farmbench/tools/livestock/registry-livestock-sales.ts#eggHousingPremiumMultiplier` from persisted `housingId`/`herd.housing`, never a caller argument | source-verified |
| Housing guide | `HOUSING_GUIDE_MATRIX` + `getHousingGuide` (`housing.ts`) advertise the premium to the agent | source-verified |
| Bedding state | `src/farmbench/engine/care.ts#careStatus` exposes `lastBeddingDays`; `src/farmbench/engine/livestock-welfare.ts#herdWelfare` pushes `stale bedding` and penalises when `beddingDays > 7`; `src/farmbench/engine/livestock-husbandry.ts#beddingHealthEffect` adds a freezing-weather health cost | source-verified |
| Predation | `src/farmbench/engine/predation.ts#predationRisk`; `advancePredationNight` runs in the Night pass (`src/farmbench/engine/labor-system.ts`) | source-verified |

## Trace

Placement: `manage_poultry action=place` -> `placeChicks` -> `checkHousingCapacity` (or the species cap when no housing exists) -> herd head raised. Housing choice is recorded on the herd at purchase (`housing: 'range' | 'confined'`) or via a `housingId` facility. Egg price reads the facility kind first, then the herd seam, so a confinement facility never earns the range premium (`eggHousingPremiumMultiplier`).

## Findings

- No new finding. The prompt's claim that bedding older than 7 days must feed a health or welfare penalty (not merely a notice) is satisfied at `livestock-welfare.ts#herdWelfare`.
- Caveat: the range premium is settled at egg sale; the `predationRisk` trade-off is a separate Night draw, so the agent can only see the risk through observations, not as a guaranteed counterweight in the guide.
