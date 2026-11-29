# Stage 4 — Weather and thermal (dairy cow, rerun3)

Verified current: heat intake consumes persisted temperature/cooling/water and flows through `advanceHerdDetail` into milk and welfare; thermal warnings observable. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Persisted thermal inputs | `livestock-ration.ts#heatIntakeFactor` (temperature, cooling, water) | source-verified | pass |
| Intake → milk/welfare | `livestock-detail-tick.ts#advanceHerdDetail`, `livestock-welfare.ts#herdWelfare`, `calibrated-livestock.ts#woodLactationYieldLbPerDay` | source-verified | pass |
| Heat/cold warning | `observe-alerts.ts`, `observe.ts#buildObservation` | source-verified | pass |
| Cooling intervention persists | `manage_livestock action:microclimate`; persisted herd state | source-verified | pass |

## Full trace

- **Tool/action:** `manage_livestock action:microclimate/water`.
- **Handler:** writes persisted thermal/cooling state; no caller thermal label.
- **Night:** tick reads weather + persisted cooling for intake and yield.
- **Observation:** heat/cold alerts with enabling tools.

## Findings / now-fixed

- No current finding at this stage.
