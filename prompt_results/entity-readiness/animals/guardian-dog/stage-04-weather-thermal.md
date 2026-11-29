# Stage 4 — Weather and thermal (guardian dog, rerun3)

Verified current: yard-housed dogs face thermal effects through generic herd reserves and persisted shelter/water state; no dedicated working-dog thermal curve. Verdict: mostly functional (GD-04).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Thermal path applies | `livestock-ration.ts#heatIntakeFactor` + `livestock-tick.ts` generic herd path | source-verified | pass |
| Shelter/water persisted | buy handler siting flags; `livestock-welfare.ts#herdWelfare` | source-verified | pass |
| Observation warns before loss | `observe.ts#buildObservation` thermal notices | source-verified | pass |
| Dedicated working-dog curve | absent | source-verified | GD-04 |

## Full trace

- **Tool/action:** `manage_livestock action:microclimate/shelter/water`.
- **Handler:** writes persisted shelter/water; no caller thermal label.
- **Night:** generic thermal effect reaches health via persisted state.
- **Observation:** thermal alerts with enabling tools.

## Findings / now-fixed

- GD-04 (Low): no dedicated thermal profile; generic seam is live and consequential.
