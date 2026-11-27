# Stage 6 — Production

**Question:** Does the live tick consume persisted poultry state for pullet-to-lay timing, photoperiod/molt multipliers, shell quality, egg accrual, feed/water cover, mortality and housing pressure, and publish actionable alerts?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| Layer production factor is consumed by live tick helpers | `src/farmbench/engine/livestock-tick-helpers.ts` lines 353, 491 import/call `layerProductionFactor`; `engine/species-husbandry.ts:242` also calls it | source-verified | Pass |
| Light/molt multipliers live in the same engine | `engine/poultry.ts#layerLayMultiplier` line 405, `#layerProductionFactor` line 446; `setLayerLightProgram` line 334, `startForcedMolt` line 368 | source-verified | Pass |
| Calibrated lifecycle baselines include poultry | `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` line 43 | source-verified | Pass |
| Feed/water cover and mortality are engine-derived | `engine/livestock-reserves.ts#reserveCoverageDays` line 272, `#dailyMortality` line 194; both consumed by livestock tick helpers | source-verified | Pass |
| Housing pressure is invariant-checked | `engine/housing.ts#checkHousingCapacity` line 500, `assertHousingInvariants` line 564 | source-verified | Pass |
| Alerts name enabling tools | `engine/poultry.ts#poultryAlerts` line 564; `obs-alerts.ts#noticeEnablingTool` line 2310 | source-verified | Pass |

## Trace

- **Input state:** registered poultry cycle, incubator batches, light hours (`LAY_LIGHT_HOURS_MIN 8` / `MAX 18`, stimulatory 14 in `poultry.ts` lines 33–35), molt stamp, reserve quantities, housing occupancy.
- **Live callers:** `advanceHatcheryNight` / `advanceLayerProgramNight` in `labor-system.ts#runNightDomainPasses` (lines 694–695); `advanceHerdForTick` in `engine/livestock-tick.ts:663`; `layerProductionFactor` in tick helpers.
- **Engine mutation:** egg accrual on herds, mortality write-down, housing pressure flags, litter/brooder decay (`species-husbandry.ts`).
- **Persisted truth:** `HerdState` poultry seam; no caller-supplied production multiplier is trusted in the tick path.
- **Observation:** `poultryAlerts`, `buildObservation` care-due reasons, reserve alerts.
- **Ledger/NAV:** egg inventory carries `eggShellQualityMultiplier` at sale; feed drawdown reduces inventory; herd value in NAV.

## What works

Production is not advisory-only: the hatchery/layer Night passes and the tick helper both call the same `layerProductionFactor`, so lighting and molt decisions reach persisted egg output. Reserve cover and mortality are derived from stored feed/water and health, and housing pressure is enforced by an invariant. The calibration constants have live callers.

## What is broken or missing

The multiplier path applies only to *registered* poultry cycles; unregistered flocks use the legacy per-head egg accrual and bypass lighting/molt entirely. No source probe was run, so the observed shell-quality and mortality values for a given seed remain unverified. The 500-egg incubator cap (stage 3) also throttles pullet supply for a large layer flock.

## Fix

Persist `registered: true` on the herd seam and include it in `get_herd_status`; publish the current `layerProductionFactor`, its component multipliers and `accruedEggsToday` in `manage_poultry status` so an agent can verify that a light change took effect after the next Night pass.

## Regression scenarios

- **Positive:** set light to 14 h, run one Night, observe a higher `layerProductionFactor` and increased egg accrual on the registered herd.
- **Negative:** with reserve cover at zero, mortality rises and the observation names `manage_livestock action:feed` as the enabling tool.
