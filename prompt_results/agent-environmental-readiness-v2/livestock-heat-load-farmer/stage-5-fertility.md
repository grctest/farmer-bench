# Stage 5 — Fertility

**Verdict: The suspected dead path is live; read/tool parity resolved.**

## Design intent

Ambient heat should reach the nightly reproduction pass through `heatFertilityFactor` and `conceptionProbability`.

## What works

- [source-verified] `advanceReproductionNight` (`advanced-reproduction.ts:227-237`) passes `tMaxC: aiWx.tMaxC` from regime-aware weather into `conceptionProbability`; wired at `labor-system.ts:690`. The prompt's "likely dead path" does **not** reproduce.
- [source-verified] The tool-driven breeding path now uses `weatherForRunDay({ seed, climate: state.climate, yearIndex, day }).tMaxC` (`tools/livestock/registry-livestock-husbandry.ts:421-426`), resolving the stale M5 finding: AI and natural-service breeding share the regime-aware value.

## What is broken or missing for the agent

- [source-verified] The 27 °C fertility threshold (`livestock-ration.ts:769`) is a literal unsynchronised with intake/health bands (L6); no `heatFertilityForecast` is surfaced before a hot spell.

## How to fix

- Derive the fertility threshold from the shared `HEAT_BANDS` table and publish a pre-loss conception-risk note in the herd read.

## Renewal (current source)

Stage is fully functional: `advanceReproductionNight` (`advanced-reproduction.ts:227-237`) passes regime-aware `tMaxC` into `conceptionProbability` (the suspected dead path never reproduced), and the tool breeding path uses `weatherForRunDay` (`registry-livestock-husbandry.ts:421-426`). `thiConceptionPenalty` (`livestock-breeding.ts`) is live. Residual: the 27 °C threshold literal (F4).
