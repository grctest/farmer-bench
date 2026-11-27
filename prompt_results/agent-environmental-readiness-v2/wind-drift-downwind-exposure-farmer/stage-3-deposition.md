# Stage 3 — Deposition

**Verdict: Functional.** A continuous deposition factor combines bearing alignment, distance decay and wind push, and directly controls complaint probability at settlement.

## Design intent

`lat.md/weather#Field weather` says deposition pays nothing inside the buffer or >60° off downwind, then decays with distance and scales with wind up to 12 m/s.

## Traced caller chain

`crop-interventions.ts:294-321` → `driftDepositionFactor({windMs, windDirectionDeg, sourceM: fieldLocationFromId(field.id), targetM from neighbour bearing/distance, bufferM, maxDistanceM: max(2000, distance×2)})` (`weather.ts#driftDepositionFactor:1340-1370`) → `probability = min(1, factor × 1.5 × driftCover × driftMultiplier × (1 + risk))` → seeded roll.

## What works (source-verified / runtime-probed)

- Deposition is zero when the target is inside the buffer or `alignment > 60°`; otherwise it is `cos(alignment)² × distanceDecay × (0.4 + 0.6 × min(1, windMs/12))` (`weather.ts:1354-1369`).
- `[runtime-probed]` With source at origin, target 500 m north, wind toward north at 8 m/s: deposition 0.60; with wind toward south: 0. The factor is genuinely continuous and directional.
- `sprayGuardCoverFactor` halves complaint odds at this call site (`crop-interventions.ts:273-279`), a real mitigation lever.

## What is broken / missing for an AI agent (source-verified)

- `fieldLocationFromId` gives a deterministic source centroid, and the agent can override it via `set_field_microclimate.locationM` (`quotes.ts:926-1016`), but `applySprayDriftComplaints` calls `fieldLocationFromId(field.id)` directly (`crop-interventions.ts:272`) rather than the persisted microclimate location used by hail — so a moved field centroid does not change drift deposition. Inconsistent seam.
- `driftDepositionFactor` is engine-only; the agent sees only the binary complaint after the fact.

## How to fix

Use `fieldWeatherProfileForField(field).locationM` as the deposition source (matching hail), and publish per-neighbour `depositionFactor` in `get_drift_risk`.
