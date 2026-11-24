# Stage 6 — Production (v4)

## Intended behavior

`lat.md/livestock.md#Poultry lifecycle and hatchery` describes pullet-to-lay timing, photoperiod and molt multipliers, shell quality and egg-unit accrual. `prompts/01-chicken-farmer.md` §4 asks whether the calibrated numbers are live rather than dead constants.

## Current state

**Works.** `advanceLayerProgramNight` (`src/farmbench/engine/poultry.ts:389`) now only performs the rearing→laying transition and molt recovery; it no longer reads or writes `productUnits`, so eggs no longer decay nightly (CF-9 fixed). `layerProductionFactor` (`:375-386`) applies photoperiod and shell quality to the *daily accrual* through the live tick, so lighting and molt have a real production payoff (CF-17). `src/farmbench/engine/calibrated-livestock.ts` values are consumed by the live tick (`src/farmbench/engine/livestock-tick.ts`, CF-13). Rearing pullets produce zero eggs until a batch reaches `laying` (CF-10 fixed).

**Broken/missing — CF-18 (High, still-open).** The same registration blackout dominates this stage: a registered mature flock has no `laying` batch (`src/farmbench/engine/poultry.ts:113`), so `layerProductionFactor` returns a zero multiplier and the correct production mechanics produce nothing until a fresh hatch+rear cycle finishes (~147 days). `lat.md/livestock.md:41` still describes the pre-CF-9 nightly-multiplier behaviour (CF-21).

## Fix

Same as stage 3: seed a `laying` batch for a registered mature layer herd (or add a no-batch fallback in `layerProductionFactor`), then update `lat.md/livestock.md:41`.

## Verdict

Production mechanics are correct and live; their activation for the documented opening flock is broken.
