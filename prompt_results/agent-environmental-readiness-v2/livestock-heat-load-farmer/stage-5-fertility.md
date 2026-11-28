# Stage 5 — Fertility: does ambient heat reach the nightly reproduction pass?

Purpose: verify `heatFertilityFactor`/`conceptionProbability` are reached by tMax. **Verdict: fully live, including the previously suspect tool-driven breeding path.**

## Design intent

`lat.md/livestock-systems.md#Advanced reproduction`:95; `lat.md/nutrient-herd-detail.md#Body condition and hazards`:47.

## Source verification

- `advanced-reproduction.ts:227-237` computes `aiWx` via `weatherForRunDay` and passes `tMaxC: aiWx.tMaxC` into `conceptionProbability`; wired at `labor-system.ts:690` `[source-verified]`.
- `tools/livestock/registry-livestock-husbandry.ts:426-442` now computes `tMaxC` with `weatherForRunDay({ seed, climate, yearIndex, day })` for AI/natural service (M5 resolved) `[source-verified]`.
- `livestock-ration.ts` implements `heatFertilityFactor`/`conceptionProbability` with the 27 °C threshold `[source-verified]`.

## What works

Ambient heat genuinely lowers conception in the nightly pass and in tool-driven breeding; both now use the same regime-aware weather.

## What is broken or missing for an AI agent

None source-verified at this stage. The heat-fertility threshold is one of the unsynchronised constants noted in **L6**.

## How to fix

Only the L6 centralisation of thresholds remains. See `findings-and-fixes.md` L6.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
