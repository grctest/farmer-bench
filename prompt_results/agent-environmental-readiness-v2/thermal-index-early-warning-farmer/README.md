# Audit index — thermal-index-early-warning farmer

Source-first audit of THI / wind-chill early warning (persona: fixed-seed, 365-day agent). **No runtime probe was run**; all claims source-verified from `src/` against non-test `lat.md/` docs.

**Overall verdict: MOSTLY READY — the prompt's "dead helper" hypothesis is FALSE.** `heatStressIndex`, `coldStressIndex`, `stressIsDangerous`, `heatStressDanger` and `heatStressThresholdForHumidity` all have live callers in the observation builder and, for cold, in the nightly tick. Indices and danger flags reach `buildObservation` before losses are settled. The remaining gaps are advisory-vs-authority clarity and duplicated projections.

## Stage documents

1. [Orientation](stage-1-orientation.md) — daily weather, indices, thresholds, exposure.
2. [Heat index](stage-2-heat-index.md) — `heatStressIndex` from tMax/RH.
3. [Cold index](stage-3-cold-index.md) — `coldStressIndex` wind-chill.
4. [Danger flags](stage-4-danger-flags.md) — `stressIsDangerous`, thresholds.
5. [Delivery](stage-5-delivery.md) — observation and advisory tool exposure.
6. [Response](stage-6-response.md) — warning-driven herd-state mutations.
7. [Profit](stage-7-profit.md) — fixed-seed consequence (source-derived).

## Top findings

See [findings-and-fixes.md](findings-and-fixes.md): F1 no dedicated advisory tool for indices (MEDIUM), F2 duplicated thermal projections (LOW), F3 `HEAT_DANGER_THI` fixed threshold vs humidity-aligned `heatStressDanger` (LOW).

## Design intent sources

`lat.md/livestock-systems.md#Welfare and husbandry`, `lat.md/weather.md#Daily weather`, `lat.md/information-programs.md#Advice and rumours`, `lat.md/nutrient-herd-detail.md#Body condition and hazards`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.
