# Stage 5 — Drift exposure (hive-siting farmer)

Verdict: **Works** — no open finding at this stage.

## What works

- **[S]** `weather.ts#driftDepositionFactor:1354` pays nothing inside the label buffer or more than 60° off downwind, then decays with distance and scales with wind (documented in `lat.md/weather.md#Field weather`); `driftSetbackDistanceM` widens the buffer with wind speed.
- **[S]** `bees.ts:1000-1019` composes `driftDepositionFactor` with the site's `siting.driftExposureFactor` (from `assessHiveSiting`) before scaling `spray_drift_exposure_probability`.
- **[S]** A successful drift roll applies `spray_drift_health_loss_points`, stamps `lastDriftExposureOrdinal` once per day and books beekeeper fallout (`bees.ts:1026-1055`) — a real state mutation, not a notice.
- **[R]** Spray-adjacent `driftExposureFactor` is 0.135 at 0.5 km neighbour distance versus 0.03 at 5 km, confirming a live distance signal.

## What is broken / missing for an AI agent

- None in the deposition/poisoning path itself. The residual risk is upstream: a placement that omits `siteKind` (`F41-02`) can leave `siting` undefined, in which case `driftProbability` uses the unmodified catalog probability (`bees.ts:998,1018`).

## Fix

No change to drift mechanics; fix `F41-02` so siting is always resolved from the actual placement.

## Evidence

[S] `src/farmbench/engine/weather.ts#driftDepositionFactor:1354`, `src/farmbench/engine/bees.ts:998-1055`, `lat.md/weather.md#Field weather`. [R] Node TS-strip probe of `assessHiveSiting('spray_adjacent', …)`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Drift exposure'. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `MAX_FIELD_SETBACK_M`, `fieldSetbackDistancesFromFeatures`, `WATER_SETBACK_MIN_DISTANCE_M`, `waterSetbackGate`. Leading caveat: [High] no 365-day siting profit lens exists and `manage_bees place` still leaves a stale `siteKind`.
