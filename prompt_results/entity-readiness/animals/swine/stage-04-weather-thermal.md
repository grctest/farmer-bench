# Stage 4 — Weather and thermal (swine, rerun3)

Verified current: heat intake consumes persisted temperature/ventilation/density and flows into gain and welfare; thermal notices are observable. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Persisted thermal inputs | `livestock-ration.ts#heatIntakeFactor` (temperature, ventilation, head/housing density) | source-verified | pass |
| Intake → gain/welfare | `livestock-tick.ts#advanceHerdForTick`, `livestock-detail-tick.ts#advanceHerdDetail`, `livestock-welfare.ts#herdWelfare` | source-verified | pass |
| Heat observation | `observe.ts#buildObservation`, `observe-alerts.ts` | source-verified | pass |
| Ventilation/water intervention persists | `manage_livestock action:microclimate/water`; `livestock-welfare.ts` persisted microclimate | source-verified | pass |

## Full trace

- **Tool/action:** `manage_livestock action:microclimate` (`airflowHours`, `shelterKind`), `action:water`.
- **Handler:** writes persisted microclimate/water state; no caller thermal label accepted.
- **Night caller:** tick reads `dailyWeather` plus persisted ventilation/density to compute `heatIntakeFactor`.
- **Persisted state:** herd microclimate and reserve water; invariants on stock.
- **Observation/ledger:** thermal alerts published; no direct cash effect except through production.

## Findings / now-fixed

- No current finding at this stage. SW-07's ventilation chore remark is a doc-level note (see stage 7).
