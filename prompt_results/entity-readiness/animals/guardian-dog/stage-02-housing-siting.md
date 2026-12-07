# Stage 2 - Housing and siting: best and worst

**Verdict: Fully functional** (source-verified; not runtime-probed).

| Gate | Evidence | Class |
|---|---|---|
| Housing cap entry | `HERD_HOUSING_CAPS.guardian_dog = WORKING_DOG_CAP` (`src/farmbench/engine/livestock-constants.ts`) | source-verified |
| Safe absence claim | The prompt says there is deliberately no entry; current source has a bounded entry of 4, so there is neither an unlimited cap nor a crash | source-verified |
| Yard/shelter | guardian yard chores (`repair_yard`, `water_yard`) in `SPECIES_CHORES`; yard water reserve constants (`GUARDIAN_YARD_WATER_L = 40`, `GUARDIAN_WATER_FRESH_DAYS = 2`) | source-verified |
| Welfare | `herdWelfare` reads persisted health/bedding/condition | source-verified |

## Findings

### GD-F01 - Prompt's "no housing cap entry" premise is stale (Low)

Current source has a bounded `guardian_dog: 4` housing cap. The behaviour is the safe one (bounded, no crash), but the prompt's explicit check would now fail on its premise.

- Fix: update the prompt/notes to say the dog shares the working-dog cap in both tables rather than being absent.
- Positive regression: a fifth dog is rejected by both the species cap and housing capacity.
- Negative regression: four dogs are accepted and the guardian assignment is bounded.
