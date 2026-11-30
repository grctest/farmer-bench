# Stage 2 — Siting score (hive-siting farmer)

Verdict: **Works, with one calibration gap** (`F41-03`).

## What works

- **[S]** `apiary-quality.ts#assessHiveSiting:675-725` scores all five site kinds in `HIVE_SITE_CONSTRAINTS` (`:615-621`): `stock_route` (colony health −1.5/day, hazard 0.25), `water_point` (−1.5/day, 0.2), `spray_adjacent` (−0.375/day, `0.15 × proximity`), and `yard`/`near_bloom` (zero hazard).
- **[R]** Stock-hazard factor is 0.25 at both 0.5 km and 5 km neighbour distance; sprayer-route hazard is 0.135 at 0.5 km and 0.03 at 5 km — the proximity term is real but only wired into sprayer route.
- **[S]** The result is a typed `HiveSitingAssessment` (`:627-643`) carrying `hazardFactor`, `driftExposureFactor` and a reason code, so downstream callers can price it rather than merely display it.

## What is broken / missing for an AI agent

- **[S]** `F41-03`: `proximity` computed at `:679-682` is unused by the stock and water branches (`:683-703`). A lethal stock-route site beside a sensitive neighbour scores identically to one far from any neighbour.
- **[S]** Tool-level placement (`bees.ts#isApiaryPlacement:171-175`) advertises only `yard|near_bloom|spray_adjacent`, while the scored domain includes `stock_route`/`water_point` via the separate `siteKind` briefing argument (`foundation-seams.ts:116-124`). An agent reading the tool's `allowedSites` list cannot learn that the two lethal site kinds are still scoreable.

## Fix

Apply `proximity` to stock and water hazard factors and publish the resolved distance; reconcile the advertised `allowedSites` with `HIVE_SITE_KINDS` (or document the two-argument siting path explicitly).

## Evidence

[S] `src/farmbench/engine/apiary-quality.ts:615-643,675-725`, `src/farmbench/engine/bees.ts:171-175`, `src/farmbench/engine/state/foundation-seams.ts:116-124`. [R] Node TS-strip probe of `assessHiveSiting` at 0.5 km and 5 km.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works with calibration gap (`F41-03`)** against current source: stage 'Siting score'. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `MAX_FIELD_SETBACK_M`, `fieldSetbackDistancesFromFeatures`, `WATER_SETBACK_MIN_DISTANCE_M`, `waterSetbackGate`. Leading caveat: [High] no 365-day siting profit lens exists and `manage_bees place` still leaves a stale `siteKind`.
