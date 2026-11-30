# Stage 1 — Orientation (hive-siting farmer)

Verdict: **Partial** — the observation view exposes siting signals, but the `get_apiary_quality` status tool does not (`F41-04`).

## What works

- **[S]** `observe.ts#ApiaryObservation:1018-1019` declares `sitingHazardFactor` and `driftExposureFactor`, and `observe-views.ts:2035-2040` publishes them from the live `ApiaryState` row written by `bees.ts:1328`.
- **[S]** `nearestSensitiveNeighbour` (`community.ts:612`) is consulted on every bee tick (`bees.ts:984`), so neighbouring sensitivity reaches site scoring.
- **[S]** `get_field_status` exposes field/weather context; `lat.md/weather.md#Field weather` documents the drift setback/deposition seam an agent should read before placing hives.

## What is broken / missing for an AI agent

- **[S]** `tools/registry/foundation.ts#apiaryQuality:609-663` returns placement, geography, grade and health but omits the live `sitingHazardFactor`/`driftExposureFactor` (`F41-04`). An agent using only the status tool sees a "safe" placement string while the bee tick prices a different hazard from a stale seam.
- **[S]** No published quality row names the nearest sensitive neighbour or its distance; the proximity computation in `assessHiveSiting` is internal to the bee tick.

## Fix

Add `sitingHazardFactor`, `driftExposureFactor`, `nearestSensitiveNeighbourId` and its distance to `apiaryQuality`, reading the same state the observation view reads. Give the two surfaces one shared projector so they cannot drift.

## Evidence

[S] `src/farmbench/engine/observe.ts:1018-1019`, `src/farmbench/engine/observe-views.ts:2035-2040`, `src/farmbench/tools/registry/foundation.ts:609-663`, `src/farmbench/engine/bees.ts:984,1328`, `src/farmbench/engine/community.ts:612`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial (`F41-04`)** against current source: stage 'Orientation'. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `MAX_FIELD_SETBACK_M`, `fieldSetbackDistancesFromFeatures`, `WATER_SETBACK_MIN_DISTANCE_M`, `waterSetbackGate`. Leading caveat: [High] no 365-day siting profit lens exists and `manage_bees place` still leaves a stale `siteKind`.
