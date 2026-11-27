# Stage 7 — Profit

Question: does a fixed-seed 365-day year make extremes consequential and repair worthwhile?

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` promises careful-vs-neglect counterfactuals; `lat.md/season-workflows.md` fixes 365 days.

## What works (source-verified)

- Damage mechanics are consequential: `applyStructureWeatherDamage` publishes a positive `writeDownCents` and NAV includes it (`infrastructure-assets.ts:794-797`; `scoring.ts:343-347`); energy settlement converts condition into cash loss (`diversified-enterprises.ts:796-801`).
- A committed lens id `weather-damage-to-panels-farmer` exists (`lifecycle-drivers-environmental.ts:926-932`) with arms `['intact','damaged']`.

## What is broken / missing for an AI agent

- **High:** that lens is `powerLens(...)` — it patches `power.availabilityFactor` (1 vs 0.55) and a synthetic electricity lot; it never triggers an extreme, damages a structure, or calls a repair tool. `src/farmbench/runner/scenario-library.ts#runLensCounterfactual` (`:788`) defaults to `days = 1`, and `runAllLensCounterfactuals` (`:830-838`) uses the default. The published delta cannot establish repair worth over a season.
- No driver in `src/farmbench/runner/lifecycle-drivers.ts` arms a hail/derecho/blizzard campaign and compares repaired vs unrepaired structures across 365 days.
- Because structure damage is event-wide (stage 3), a careful agent cannot improve outcome by siting panels outside a swath — the main mitigation lever the lens promises is absent.

## How to fix

- Add a 365-day `structural_resilience` driver: arm a storm campaign on a fixed seed, repair in the careful arm, skip repair in control, and compare realized NAV **and** settled energy cash.
- Make storm structure targeting swath-aware before claiming siting resilience.
