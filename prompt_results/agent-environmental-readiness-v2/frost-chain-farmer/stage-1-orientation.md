# Stage 1 — Orientation

**Verdict: Exposed/reachable; partial intelligence.**

## Design intent

`lat.md/crops.md#Planting timing and weather losses` expects tender crops, stage and forecast night lows legible.

## Traced caller chain

`get_field_status`/`get_climate`/forecast → observation; `frostPlantingGate` (`water-rights.ts:902`).

## What works (evidence)

- [source-verified] Three tender/hardiness sources exist and the gate is reachable (`water-rights.ts:866-902`, `weather.ts:46`, `agronomy.ts:212`).

## What is broken or missing for an AI agent (evidence)

- [source-verified] Three tender/hardiness tables disagree (7 vs 5 crops vs a third scheme).
- [source-verified] No frost forecast arming state published in `FieldObservation`.

## How to fix

- Unify on one exported tender/hardiness table consumed everywhere; publish forecast/arming/capacity fields.
