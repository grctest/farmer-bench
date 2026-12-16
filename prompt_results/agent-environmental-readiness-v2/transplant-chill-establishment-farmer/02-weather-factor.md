# Stage 2 — Weather factor

Question: does `transplantWeatherFactor` derive establishment from the seeded night cold, not a caller bonus?

## What works

- **source-verified** `transplantWeatherFactor(seed, day, yearIndex)` reads `weatherForRunDay({seed, day, yearIndex}).tMinC` and returns `0.9` at or below 0 °C, `0.95` at or below 5 °C and `1` above - a seeded weather read, not a caller value.
- **source-verified** the same helper is used by the preview and by hand-off (`effectiveFactor`), so the number the agent sees is the number applied.
- **source-verified** the batch health factor multiplies in (`effectiveFactor` from `transplantEstablishmentPreview`), so a sick batch is worse than a healthy one at equal cold.

## Gaps

- **source-verified** the factor is a three-step function of the night minimum only: 3 °C and 0 °C are identical, and 5.1 °C is full bonus. There is no continuous response.
- **source-verified** it calls `weatherForRunDay` without a climate regime or field profile, so it is regime-blind and ignores frost pockets (the prompt's "[Medium-High] regime-blind" caveat is confirmed).
- The cold factor applies to the *bonus*, not to stand survival - a cold transplant loses bonus but never dies.

## Fix

- `src/farmbench/engine/transplants.ts#weatherFactorForNightMin`: make it continuous (e.g. linear 0.85→1 between −2 and 8 °C) and resolve weather through `weatherForStateRead` with the field microclimate.
