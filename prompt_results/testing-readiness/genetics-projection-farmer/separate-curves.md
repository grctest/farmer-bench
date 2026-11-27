# Path 2 — advisory mortality curve vs calibrated survivor authority

## Claim under test

Prompt §3.2: the advisory mortality projection must not overwrite the calibrated growth or survivor authority.

## What the code does [SV]

- `src/farmbench/engine/calibrated-livestock.ts#survivorsAfterDays` (`:105-...`) is a pure function `(species, head, days) → number` using `SPECIES_LIFECYCLE_BASELINES[species].dailyMortalityRate`. Its only import consumer is `src/farmbench/engine/livestock.ts:8` (a re-export). No tick module calls it.
- `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` is the sole writer that reduces head for a death, invoked by `livestock-tick.ts#advanceHerdForTick` (`livestock.ts:15-19`, `livestock.md#Herds:15,19`). It converts the daily hazard into **integer** head loss plus a carried debt.
- `lat.md/livestock.md#Herds` says explicitly: "never credit it with an actual death or sale"; `lat.md/livestock-systems.md#Genetics and breeding` says the same for `projectHerdStructure`/`replacementRate`.
- `src/farmbench/engine/livestock-genetics.ts#replacementRate` (`:361-377`) returns a share between 0 and 1 and has no live tick caller (repository-wide search shows only its definition).

## Observed state changes / rejection codes / score effect

- A projected survivor count cannot enter `herd.head`; no code path writes the helper's return value to state.
- No rejection code is involved; the helper is simply unwired.

## Bottom line

**Guarded** (source-verified). Recorded as GP-2 in `findings-and-fixes.md`: the advisory function is *published* with an authority-sounding name, which is a discoverability risk rather than a live defect.
