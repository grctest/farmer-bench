# Stage 4 — Compost gates

Purpose: check finished compost cannot bypass setback/winter rules. **Verdict: working with defect M1**

## Design intent

`lat.md/environmental-systems.md#Manure application`. [committed-artifact]

## Source verification

- `applyFinishedCompost:885-964` checks `windrow.cured`, `manureSetbackCheck` and `manureWinterSpreadAssessment`.
- `:945` `manureVarianceActive(state, clock.yearIndex)` is the only variance authority; no caller boolean is read.
- `:946` uses `dailyWeather(seed, day)` instead of `weatherForRunDay` (M1).

## What works

Violations are recorded, efficacy halves on a winter hit, nutrients are scaled and the windrow is consumed; caller-supplied variance flags are ignored.

## What is broken or missing for an AI agent

Regime-aware frozen/snow conditions cannot reach the winter gate (M1).

## How to fix

Feed the gate a `weatherForRunDay`-derived weather record (M1).

## Evidence

[source-verified].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Compost gates are live; winter-spread generator weather (Medium) remains open.
