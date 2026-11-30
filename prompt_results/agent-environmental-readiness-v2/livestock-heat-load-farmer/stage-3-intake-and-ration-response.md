# Stage 3 — Intake and ration response

**Verdict: Real gain/milk math, but two divergent computations per tick.**

## Design intent

Heat-adjusted intake cuts should flow into gains and milk; `lat.md/livestock-systems.md#Nutrition and growth` lists `heatIntakeFactor` as the shared adjuster.

## What works

- [source-verified] `livestock-tick.ts:236-253` derives baseline and levered `heatIntakeFactor` from run weather for health/mortality, and `livestock-husbandry.ts:214-239` derives an effective intake factor for gain/yield; both mutate ration outcomes.

## What is broken or missing for the agent

- [source-verified] The two computations use different fallbacks and purposes (M4), so a careful agent cannot predict which factor prices gain versus mortality.
- [source-verified] `get_herd_status` intake read is regime-blind (H1).

## How to fix

- Compute one `heatFactor` in `thermalReserveForHerd` and pass it to `herdDiscipline` via its input for thermal multiplier, gain and yield.

## Renewal (current source)

Stage is functionally live but split: `heatFactorForHerd` is now shared by `livestock-husbandry.ts:212` and `livestock-tick.ts:218` for gain/yield and health, but `livestock-tick.ts:732` still calls `heatIntakeFactor` separately (F3). Both mutate real ration outcomes.
