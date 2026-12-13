# Stage 10: Interaction with the crop and enterprise served

Verdict: **Functional**. A post-sowing, in-window, fit pass moves real crust and yield-potential state; a wrong-window or wet pass is consequential and disclosed.

Trace: `roll` order completes → `applyFieldOperationCompletion`
(`src/farmbench/engine/crop-operations.ts:2156-2300`) → persisted
`cropStand.crustLossPct`/`crustRain48hMm`/`emergedPlantsPerAcre`/
`yieldPotentialPerAcre`, `field.lastRollYearIndex/Day`, `residueKgHa` →
later planting reads `lastRoll` for the establishment leg
(`src/farmbench/engine/crop-completion.ts:983-996`; `src/farmbench/engine/yield.ts:501-510`)
→ `buildObservation` notice.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Firming improves contact: in-window fit pass | `crop-operations.ts:2166-2184`; yield ×1.025 `2236-2242` | Yes | source-verified |
| Breaks crust and lets emerged plants recover | `advanceCrustLossAccumulator(..., breaksCrust: earnsBonus)` `2188-2200`; `recoveredEmerged` `2201-2220` | Yes | source-verified |
| Wet pass caps/crusts and adds loss | `tooWet = saturation > 0.85` `2168`; `crustPenalty` `2184`; yield ×0.97 `2238` | Yes | source-verified |
| Beats/plays with `crustingEmergenceLossFraction` | `src/farmbench/engine/timing-curves.ts` calibrated crust curve; the accumulator persists its realized loss on the stand | The roll writes the stand-side loss/recovery; the curve remains the calibrated basis | source-verified |
| `crustingStandFactor` is a deprecated alias | `timing-curves.ts:227-228` | Yes; not a second settlement path (ROLLER-R-02 remains, Low) | source-verified |
| Wrong crop / outside window refused or consequential | `inWindow` requires stand and ≤5 days post-sowing (`ROLL_WINDOW_DAYS` `timing-curves.ts:1153`); `ROLL_WINDOW_CLOSED` notice names `manage_work_windows` `2266-2290` | Consequential, not silently accepted | source-verified |
| Pre-plant pass carries a 2.5% leg at sowing | `ROLL_PRE_PLANT` notice `2270-2279`; `crop-completion.ts:983-996` | Yes, within 5 days | source-verified |
| Persists through `runTick` | stand/field fields are persisted state | Yes | source-verified |

## Notes

- The pass is single-use per stand (`rollLegAvailable` `2176-2183`), so repeat passes settle residue but cannot double-dip the yield leg.
