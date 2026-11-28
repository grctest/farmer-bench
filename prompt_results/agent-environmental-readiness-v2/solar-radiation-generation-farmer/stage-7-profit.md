# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward high-radiation years and punish low ones?

## Design intent

The prompt lens asks for settled-revenue evidence over a full season under a fixed seed.

## What works (source-verified + runtime-probed)

- The underlying mechanics are seed-sensitive: **runtime-probed** season solar 5548.6 / 5614.7 / 5558.1 MJ for seeds 1/2/3, which settlement turns into roughly proportional kWh and revenue.
- Committed counterfactual infrastructure exists (`runner/scenario-library.ts#runLensCounterfactual`, `runAllLensCounterfactuals`).

## What is broken / missing for an AI agent

- **F-01 (High):** the committed lens evidence is a 1-day power/NAV proxy. `powerLens` (`lifecycle-drivers-environmental.ts:522`) backs this id (`:919-925`), patches `availabilityFactor` and a synthetic lot, and never converts or settles energy. `runLensCounterfactual` defaults `days = 1` (`:791`), and `runAllLensCounterfactuals` (`:830-838`) does not override it.
- Consequence: there is no committed artifact showing that radiation changes *settled* cash across a 365-day season for this persona.

## How to fix

Replace the proxy spec with a 365-day `solar_year` driver that converts a field and settles contracts on seeds 1/2/3, reporting realized settlement cash and NAV.

## Previously-reported-now-fixed

None in this stage: the 1-day proxy finding still reproduces exactly as before.
