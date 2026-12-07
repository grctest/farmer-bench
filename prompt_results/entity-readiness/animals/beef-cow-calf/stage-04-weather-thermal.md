# Stage 4 - Weather and thermal conditions: good and bad

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Heat intake | `heatIntakeFactor` -> `heatFactorForHerd` -> `livestock-tick.ts` | source-verified |
| THI conception penalty | `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` (bounded 0.15) added in `#gestationLossProbability` with weather supplied by `advanceHerdGestation` | source-verified |
| Gestation-loss cap | `gestationLossProbability` caps total at 0.25 | source-verified |
| Recovery share | `SPECIES_HEAT_RECOVERY_SHARE.beef_cow_calf = 0.4` | source-verified |
| Forewarning | `buildObservation`/`observe-alerts.ts` weather and livestock readouts | source-verified |

## Findings

None new. C-F1 (no THI authority) is resolved in current source, matching the prompt's note.
