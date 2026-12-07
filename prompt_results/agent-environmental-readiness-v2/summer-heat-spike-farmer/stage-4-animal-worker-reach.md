# Stage 4 — Animal and worker reach

Question: does the spike raise heat load or safety risk through the documented bands, with an
enabling mitigation?

Verdict: **Functional.**

## Evidence matrix

| Dimension | Evidence | Class |
| --- | --- | --- |
| Livestock heat intake | `heatIntakeFactor(runWx.tMaxC)` (`src/farmbench/engine/livestock-tick.ts:838`) → `src/farmbench/engine/livestock-ration.ts:925-931` | source-verified |
| Livestock thermal consequences | `thermalReserveForHerd` consumes `runWx` (`livestock-tick.ts:802-817`) | source-verified |
| Worker heat injury | `heatInjuryFactor(nightWeather.tMaxC)` (`src/farmbench/engine/labor-system.ts:797-798`) → `HEAT_STRESS_TEMP_C = 32`, `+8%/°C` (`src/farmbench/engine/safety-system.ts:70-76`) | source-verified |
| Safety incident rate | `safetyIncidentRate` consumes the heat factor (`safety-system.ts:58`) | source-verified |
| Warning alert | forecast `tMaxC >= HEAT_STRESS_TEMP_C` publishes a notice with mitigation `manage_livestock action:microclimate` and `manage_water_ops` (`src/farmbench/engine/observe-alerts.ts:2718-2722`) | source-verified |
| Mitigation | `microclimate` / water operations tools exist in the livestock registry | source-verified |
| Ledger/NAV | intake/health/mortality and injury costs feed herd value and NAV (`scoring.ts:777`) | source-verified |

## Per-stage trace

- Tool/schema: mitigation via `manage_livestock action=microclimate` and water ops.
- Registration: thermal helpers called inside the herd tick and labour injury roll.
- Handler: heat intake slides from 32 °C; safety hazard rises 8% per °C above 32.
- Engine mutation: lower intake → lower gain/yield; higher injury roll.
- Night caller: both run on Night (`night` gates in `livestock-tick.ts`, `labor-system.ts`).
- Persisted state: herd reserves/health and worker injuries persist.
- Observation: `observe-alerts.ts:2718-2722` names the enabling tools.
- Ledger/NAV: treatment/injury costs and herd value.
- Evidence class: source-verified.

## Notes

- The same 32 °C threshold is shared by the livestock heat-intake band and the worker safety
  factor, so a spike of 5-9 °C on a warm summer day reliably crosses it.
- The warning is forecast-based and names its mitigation, so the stage satisfies the
  "enabling mitigation" requirement.
