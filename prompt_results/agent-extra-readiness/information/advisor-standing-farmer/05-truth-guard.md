# Stage 5 — Truth guard

**Question:** is the engine's hidden `truth` field absent from every published advice payload?

## What works

- `src/farmbench/engine/info-network.ts#adviceObservation:315-354` pulls the reported value toward source bias with noise, rounds to two decimals and publishes a coarse band derived from published parameters — never the realized noise draw or hidden `truth`. `advisorAdvice` returns no truth. `lat.md/information-programs.md#Advice and rumours` requires exactly this. No standing path leaks truth. **[source-verified]**

## What is broken / missing

- No residual leak. **[source-verified]**

## How to fix

- None at this stage; preserve `adviceObservation`'s separation when adding standing fields.
