# Stage 3 - Intake and ration response

## What works (source-verified)

- `heatIntakeFactor` multiplies ration/inventory consumption in the live tick (`livestock-tick.ts` line 872 for layers; the herd discipline path carries the factor for managed herds).
- `evaluateRation` (livestock-ration.ts) scores a mix against phase needs and applies heat intake, water sizing and ration-switch penalties; `herdDiscipline` applies gain/yield multipliers from ration, brooder and water penalties.
- Milk and weight gain derive from feed sufficiency (`herdSufficiency`), so a heat intake cut reduces production through the ordinary path.
- `sizeWater` adjusts water need with heat, and stock-water outage is state-derived.

## Gaps for an agent

- **Possible double penalty for unmanaged layers.** The code comments that a managed flock carries the heat factor inside `herdDiscipline`, so `baselineHeatFactor` is applied only to unmanaged layers - but the prompt's caveat says unmanaged layer flocks pay twice. Whether the second charge comes from the production factor, I could not prove statically without a runtime trace (reported as the prompt's caveat, source shows the explicit single-charge intent).
- The agent cannot see the applied intake factor on the herd record, only its consequences (Low).

## Verdict

**Functional**: heat-adjusted intake really cuts gain and milk.
