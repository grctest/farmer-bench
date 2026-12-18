# Stage 5 — Proximity

Question: are complaints spatially and causally plausible?

## What works

- **source-verified** `nearestSensitiveNeighbour` filters by per-kind drift radius (`DRIFT_KIND_MAX_DISTANCE_KM`, community.ts:864-883) and sensitivity, then sorts by distance and id (1148-1166).
- **source-verified** spray drift settlement uses real field geometry, bearing, wind direction and a seeded exposure roll; only downwind, exposed neighbours are charged (crop-interventions.ts:344-434).
- **source-verified** causal, wildlife and security paths now choose a target per kind through `complaintTargetForKind` (community.ts:1209-1232, 1400-1401, 1553-1554, 1604, 1710), rather than the old single `[0]` index.
- **source-verified** `waterSetbackGate` (community.ts:913-952) reports a water-body setback with field-level `distanceToWaterM` and a 30 m minimum, and `wildlifeAlerts` raises a crop-damage complaint-risk alert with an enabling tool (wildlife.ts:625-638, 829-879).

## Gaps

- Targeting is inconsistent across sources: the catalog-event path still uses `(next.neighbours ?? [])[0]` for odour/noise/trespass/crop_damage (community.ts:1667-1670); `complaintTargetForKind` sends noise to the town first, and odour/crop_damage to `nearestSensitiveNeighbour`, which on the shipped catalog is the creek water body at 0.4 km (neighbours.json order: hansen 0.8, orchard 1.2, apiary 0.6, creek 0.4, town 2.5, foodbank 3.1, coop 4.2) (NF-6).
- `waterSetbackGate` is called only by `get_drift_risk`; no spray path reads it, so its `enablingTool: 'spray_field'` points at a tool that does not enforce it (NF-10).
- `get_drift_risk` derives wind from `dailyWeather(seed, day)` rather than the regime-aware, field-local resolver used by settlement (NF-17).
- No complaint kind applies distance decay to its standing magnitude; only the spray path uses physical exposure.

## Fix

- One per-kind target resolver with recipient semantics, used by every source.
- Enforce the water setback in the spray booking/label path or demote it to an advisory.
- Read weather through `weatherForStateRead`/`weatherForField` in `get_drift_risk`.
- Scale non-spray magnitudes by distance from the nuisance source.
