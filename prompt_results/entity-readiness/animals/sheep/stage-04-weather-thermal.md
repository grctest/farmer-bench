# Stage 4 - Weather and thermal conditions: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Heat intake | `heatIntakeFactor` -> `heatFactorForHerd` -> `src/farmbench/engine/livestock-tick.ts` | source-verified |
| Recovery share | `SPECIES_HEAT_RECOVERY_SHARE.sheep = 0.5` (`src/farmbench/engine/livestock-ration.ts:983-991`) | source-verified |
| Shear relief | `shearReliefActive` (husbandry) feeds heat relief via `shornSheep` in `heatFactorForHerd` inputs (`livestock-husbandry.ts` lines ~420/442) | source-verified |
| Flystrike | `WELFARE_SPECIES_BANDS.sheep = { beddingSensitive: true, flyStrike: 0.4, flyMortality: 0.001 }` (`src/farmbench/engine/livestock-husbandry.ts:746-760`); shorn pays 0.15 health/day and no strike mortality (`:898-899`) | source-verified |
| Forewarning | `buildObservation` weather alerts | source-verified |

## Findings

None new. Shorn sheep carry about a third of the unshorn strike health penalty (0.15 vs 0.4) and none of its strike mortality, and heat relief is a real state the agent can trigger by shearing. Enhancement-pass correction: the original table cited `SPECIES_FLY_RISK`; the current symbol is `WELFARE_SPECIES_BANDS`, and the original "roughly a quarter" understates the shorn share.
