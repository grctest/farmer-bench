# Stage 7 — Profit

Question: does a fixed-seed 365-day year reward cold readiness and punish ignored freeze risk?

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` promises careful-vs-neglect NAV counterfactuals on a fixed seed.

## What works (source-verified)

- Cold risk is monetized in-engine: breakdowns set `outOfService` with downtime (`machinery-system.ts:394-407`), nightly cold exposure reduces condition and resale (`:1691-1703`), and repair/fuel/lay-up cost real cash (stages 5–6).
- `lifecycle-drivers-environmental.ts` has an id `cold-start-machinery-farmer` with arms `['warmed','cold-start']` (`:940-946`).

## What is broken / missing for an AI agent

- **High:** that entry is `machineLens(...)` (`:457-471`), which merely patches `machine.condition`/`resaleValueCents` to `SOUND`/`WORN` constants (`lifecycle-drivers-environmental.ts:674-685`). It never sets a winter/summer fuel grade, a freezing day, a breakdown roll or a lay-up. `scenario-library.ts#runLensCounterfactual` (`:788`) defaults to `days = 1` and `runAllLensCounterfactuals` (`:830-838`) uses the default. No 365-day season compares warmed vs exposed machinery.
- No lifecycle driver exercises `createMachinerySystem` over freezing days with careful winter diesel/lay-up versus control summer diesel exposure.
- The cited `COLD_START_UPSET_PCT` is absent (stage 3), so even a test cannot import the published magnitude.

## How to fix

- Add a 365-day `cold_start` driver with two arms (winter diesel + lay-up vs summer diesel + no cover) that runs the standard systems, and compare condition, breakdown downtime, repair cash and NAV.
- Export `COLD_START_UPSET_PCT` and use it in both the driver and engine.
