# Stage 7 — Profit: do identical regional conditions yield different field results?

Purpose: decide whether microclimate is consequential in a fixed-seed year. **Verdict: consequential for profiled fields on the weather/hail/frost path, but three surfaces drop the profile.**

## Design intent

`lat.md/spatial-realism.md#Grid truth`:15; `lat.md/crops.md#Yield and harvest`:27; `lat.md/cli-and-operations.md#Replay and reporting`:25.

## Source verification

- `weather.ts:770` and `agronomy-field-weather.ts:104` apply frost/elevation offsets to field temperature and stand risk; `weather.ts:1318` applies the hail multiplier `[source-verified]`.
- `harvest-moisture.ts:30-54` applies drydown rate where the seam is present `[source-verified]`.
- Dropping surfaces: cell path (M3), harvest settlement (M2), default observation (M5), one-field default scenario (L6) `[source-verified]`.

## What works

Two fields with different profiles genuinely diverge in temperature, stand risk, hail damage and (when profiled) harvest moisture under the same sky.

## What is broken or missing for an AI agent

- **M2/M3/M5/L6:** the agent cannot rely on profile differences reaching cell simulation, settlement or the default observation, and most default fields have no profile, so the advantage is opt-in `[source-verified]`.

## How to fix

Resolve profiles in settlement and cells, publish them in observation, and derive them for every field. See `findings-and-fixes.md` M2, M3, M5, L6.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence; no profit magnitude was measured by execution.
