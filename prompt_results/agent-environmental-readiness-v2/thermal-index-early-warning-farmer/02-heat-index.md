# Stage 2 - Heat index

`heatStressIndex`, the heat danger band, and how it is computed from tMax.

## What works

- `heatStressIndex(tempC, rhPct)` (`livestock-depth.ts:261-272`) is the NWS
  THI in Fahrenheit-equivalent units, clamped to 0-100% humidity and rounded.
- `heatStressThresholdForHumidity(rhPct)` is the THI at the live 32 C band
  (`livestock-depth.ts:274-277`), and `heatStressDanger(tMaxC, rhPct)` compares
  the two (`280-282`).
- THI is live: the tick and observation compute it, and
  `livestock-breeding.ts#thiConceptionPenalty` (`353-359`) turns THI above the
  humidity threshold into a bounded conception penalty (0.005 per THI point,
  capped at 0.15) that feeds gestation-loss probability
  (`livestock-breeding.ts:366-382`).
- The heat-intake leg starts at 32 C through `heatFactorForHerd`
  (`livestock-husbandry.ts:224-250`).

## What is broken or missing

1. **`heatStressDanger` reduces to `T >= 32`.** The humidity term is identical
   on both sides of the comparison, so the function is exactly the dry-bulb
   band - the THI adds nothing. That is defensible (it aligns warning with the
   tick trigger) but it is not a THI warning, and the published
   `HEAT_DANGER_THI` = 80 is then never used for heat danger.
2. **`stressIsDangerous(index, 'heat')` has no caller.** Grep of `src/` shows
   only `'cold'` is ever passed (`livestock-tick.ts:245`,
   `observe-views.ts:3566`, `foundation.ts:586`), so the THI-80 heat rule is
   dead code.
3. **THI warning magnitude does not match heat-loss magnitude.** The THI
   conception penalty and the intake factor are different formulas; a rising
   THI does not predict the intake loss the agent is warned about
   (`livestock-ration.ts#heatFactorForHerd`).

## Fixes

- Pick one heat authority: either publish
  `heatDanger: stressIsDangerous(thi, 'heat')` and document the THI-80 band, or
  keep the 32 C rule and remove/rename `HEAT_DANGER_THI` as advisory.
- Derive the intake factor from the same THI (or publish the THI-to-loss
  mapping and use it in both).
- If both rules are kept, label each with its basis.
