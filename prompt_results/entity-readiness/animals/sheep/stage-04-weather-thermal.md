# Stage 4 - Weather and thermal conditions: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Heat intake | `heatIntakeFactor` -> `heatFactorForHerd` -> `src/farmbench/engine/livestock-tick.ts` | source-verified |
| Recovery share | `SPECIES_HEAT_RECOVERY_SHARE.sheep = 0.5` | source-verified |
| Shear relief | `shearReliefActive` (husbandry) feeds heat relief via `shornSheep` in `heatFactorForHerd` inputs (`livestock-husbandry.ts` lines ~420/442) | source-verified |
| Flystrike | `SPECIES_FLY_RISK.sheep = { beddingSensitive: true, flyStrike: 0.4, flyMortality: 0.001 }`; shorn penalty 0.15 (`livestock-husbandry.ts` ~749/898) | source-verified |
| Forewarning | `buildObservation` weather alerts | source-verified |

## Findings

None new. Shorn sheep carry roughly a quarter of the unshorn strike penalty, and heat relief is a real state the agent can trigger by shearing.
