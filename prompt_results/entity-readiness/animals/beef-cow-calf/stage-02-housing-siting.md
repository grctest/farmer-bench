# Stage 2 - Housing and siting: best and worst

**Verdict: Partially functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Housing cap | `HERD_HOUSING_CAPS.beef_cow_calf = 40` (`src/farmbench/engine/livestock-constants.ts`), consumed by tick, welfare, husbandry and `buyLivestock` structure checks | source-verified |
| Pasture rotation | `src/farmbench/engine/grazing.ts` + `housing.ts#establishPaddock`/`creditGrazedIntake`; paddock rest and fence state are tick-consumed | source-verified |
| Overgrazing | pasture feed per head drives `feedSufficiency` and condition in `livestock-tick-helpers.ts`, so an overgrazed paddock lowers gain/condition | source-verified |
| THI disclosure | `heatStressIndex` from `livestock-ration.ts`/weather; heat factor is live in `livestock-tick.ts`; observation alerts include weather | source-verified |

## Findings

None new. Barn capacity is enforced through the same structure-capacity path as other species.
