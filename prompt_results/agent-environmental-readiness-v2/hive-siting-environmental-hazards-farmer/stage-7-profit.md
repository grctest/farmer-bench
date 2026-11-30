# Stage 7 — Profit (hive-siting farmer)

Verdict: **Unproven** — the published counterfactual is a 1-day honey-grade proxy (`F41-01`).

## What works

- **[C]** `docs/reference/scripted-year-baseline.json` publishes the scripted driver over `days: 365` for seeds 1–3, with recomputed-profit-checked `profitable` flags (all `false`), and a passing hive-siting lens row (seed 3, `deltaCents: 75000`).
- **[S]** `scripts/reference-year.ts:25` regenerates the lens rows through `runAllLensCounterfactuals()`; `scenario-library.ts:789-829` runs both arms through the public dispatcher and reports NAV/cash/hash deltas, so the harness itself is functional.

## What is broken / missing for an AI agent

- **[S]/[C]** `F41-01`: the hive lens is `lotLens(..., 'honey lot grade', { grade: 'A' }, { grade: 'processing' }, ...)` (`lifecycle-drivers-environmental.ts:890-897`), not a siting decision; `scenario-library.ts:795` gives it a 1-day horizon because no `horizonDays` is set. The committed `deltaCents` therefore measures a one-day grade patch, not a season of careful relocation versus lethal siting.
- **[S]** `ENVIRONMENTAL_LENSES` (`lifecycle-drivers-environmental.ts:14-20`) has no siting member, and no test/script passes a 365-day override for this lens (`tests/unit/final-cross-dispatcher-lenses.test.ts:59` explicitly passes `1`).

## Fix

Add a 365-day `hive_siting_year` lens/driver whose arms call the public placement/reposition tools with safe versus hazardous `siteKind`, publishing realised honey sales, colony losses and NAV. Mark the existing lot-grade row `proxy: true` so it is not read as season evidence.

## Evidence

[C] `docs/reference/scripted-year-baseline.json:9-41,735+`, `tests/unit/final-cross-dispatcher-lenses.test.ts:59`. [S] `src/farmbench/runner/lifecycle-drivers-environmental.ts:14-20,890-897`, `src/farmbench/runner/scenario-library.ts:789-829`, `scripts/reference-year.ts:25`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Unproven (`F41-01`)** against current source: stage 'Profit'. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `MAX_FIELD_SETBACK_M`, `fieldSetbackDistancesFromFeatures`, `WATER_SETBACK_MIN_DISTANCE_M`, `waterSetbackGate`. Leading caveat: [High] no 365-day siting profit lens exists and `manage_bees place` still leaves a stale `siteKind`.
