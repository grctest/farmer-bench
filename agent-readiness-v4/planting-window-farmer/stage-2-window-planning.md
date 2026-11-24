# Stage 2 — Window planning (v4)

## Intended behavior

`prompts/28-planting-window-farmer.md` §3.2 asks for early/late yield slopes per crop, soil-temperature gates, frost-tender gates and overrides.

## Current state

**Works (source-verified, runtime not re-probed).** `PLANTING_SLOPES` (`src/farmbench/engine/timing-curves.ts:259-295`) and `FINAL_PLANTING_DAYS` (`:690-705`) exist with published extension-service magnitudes. The legacy slope is genuinely priced at settlement: `plantingDateYieldFactor` and `finalPlantingCoverage`/`FINAL_PLANTING_VOID_FACTOR` are applied in `src/farmbench/engine/crop-completion.ts:500-518`. Frost-tender gates block tender crops without `frostOverride` (`src/farmbench/engine/water-rights.ts:640-684` region). `calibratedPlantingSoilTempGate` is now live on the zoned planning path (`src/farmbench/engine/crop-zones.ts:325`).

**Broken/missing.** PW-02: none of these tables are surfaced to the agent (see stage 1). PW-06: two final-planting tables disagree — `timing-curves.ts:691,693` (corn 150, soybean 170) vs `src/farmbench/engine/calibrated-finance.ts:143,156` (corn 151, soybean 166), the latter feeding insurance. PW-01 residual: `calibratedPlantingYieldFactor` (`timing-curves.ts:313`) is still unwired; whole-field settlement uses the legacy curve (`crop-completion.ts:82,506`).

## Fix

Expose the calendar, merge the two deadline tables, and wire the calibrated yield factor in whole-field settlement. Exact fixes in `findings-and-fixes.md`.

## Verdict

The timing curves are real and partly wired, but the agent cannot plan against them and one table still disagrees with insurance.
