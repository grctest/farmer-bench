# Findings and fixes — hive-siting environmental hazards farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Water-point hazard, site-dependent drift and hazard clearing on reposition are resolved. Four findings remain (1 high, 2 medium, 1 low): no 365-day siting profit lens, `manage_bees place` leaves a stale `siteKind`, neighbour proximity applies only to the sprayer route, and the quality tool omits siting factors.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F41-01 | HIGH | No fixed-seed 365-day hazard-aware siting profit evidence | `[source-verified]` + `[committed-artifact]` | `runner/lifecycle-drivers-environmental.ts:890-897`; `scenario-library.ts:795` |
| F41-02 | MEDIUM | `manage_bees place` leaves a stale `seam.siteKind` | `[source-verified]` + `[runtime-probed]` | `tools/livestock/registry-livestock-bees-actions.ts:180-187`; `engine/bees.ts:983-992` |
| F41-03 | MEDIUM | Sensitive-neighbour proximity applied only to sprayer-route hazard | `[source-verified]` + `[runtime-probed]` | `engine/apiary-quality.ts#assessHiveSiting:679-712` |
| F41-04 | LOW | `get_apiary_quality` omits current siting/drift factors | `[source-verified]` | `tools/registry/foundation.ts:609-663` |

### F41-01 — HIGH — No 365-day hazard-aware siting profit evidence

The committed lens is a `lotLens('hive-siting-environmental-hazards-farmer', …)` with no `horizonDays`, so `scenario-library.ts` resolves `days ?? spec.horizonDays ?? 1` and the row is a 1-day honey-grade proxy. No siting lens exists in `ENVIRONMENTAL_LENSES`, so the prompt's profit question has no season-level evidence.
**Fix:** add a `hive_siting_year` driver (or lens with `horizonDays: 365`) that calls `manage_bees place`/`reposition` with contrasting `siteKind` values on seeds 1/2/3 and publishes mortality, honey kg and realized cash/NAV; label the lot-grade row `proxy: true`.
**Regression scenarios:** positive — a careful siting season outperforms a lethal site on realized NAV; negative — only a 1-day lot-grade delta is published.

### F41-02 — MEDIUM — Stale `siteKind` on placement

`manageBeesPlace` builds the seam patch from the briefing plus `colonyId` and omits `siteKind`; `upsertApiarySeam` merges over the prior seam, and `bees.ts` reads `seam.siteKind` (not `entry.placement`) when calling `assessHiveSiting`. Reposition correctly stamps `siteKind`, but placement can keep the previous site's hazard profile. `isApiaryPlacement` also restricts `site` to `yard|near_bloom|spray_adjacent` while `HIVE_SITE_KINDS` admits `stock_route`/`water_point`.
**Fix:** overwrite `siteKind` with the resolved placement (or caller `siteKind`) on every placement, mirroring the reposition fix; unify `isApiaryPlacement` with `HIVE_SITE_KINDS`.
**Regression scenarios:** positive — moving a hive to a water point immediately applies the water-point hazard; negative — the old hazard profile persists after placement.

### F41-03 — MEDIUM — Neighbour proximity only on sprayer route

`assessHiveSiting` computes `proximity` from `nearestSensitiveNeighbour` but applies it only to `spray_adjacent`; the `stock_route` and `water_point` branches return flat 0.25/0.2 regardless of distance.
**Fix:** multiply stock and water `hazardFactor` by `proximity` and publish the resolved neighbour distance.
**Regression scenarios:** positive — stock/water siting near a sensitive neighbour raises hazard; negative — the hazard is flat at any distance.

### F41-04 — LOW — Quality tool omits siting factors

`foundation.ts#apiaryQuality` publishes grade, health, placement, geography and winter risk but no `sitingHazardFactor`/`driftExposureFactor`, though observation carries both and the engine writes `sitingHazardFactor`.
**Fix:** add both fields from the same `ApiaryState` fields used by observation.
**Regression scenarios:** positive — the status tool shows live hazard; negative — the agent must query observation.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| Water-point hazard not represented | RESOLVED `[source-verified]` | `SITING_WATER_HAZARD` branch in `apiary-quality.ts#assessHiveSiting` |
| Drift cosmetic / not site-dependent | RESOLVED `[source-verified]` | `weather.ts#driftDepositionFactor`, `bees.ts` placement geometry |
| Hazard survives relocation | RESOLVED for reposition `[source-verified]` | `registry-livestock-bees-actions.ts#manageBeesReposition` stamps `siteKind` (residual placement path is F41-02) |

## Evidence chain (no fix needed)

Stock, water and sprayer hazards are scored and reachable via the `siteKind` briefing argument; drift deposition varies with wind/direction/distance and chosen site; poisoned colonies lose health; siting hazard cuts honey and hive value; nearest sensitive neighbour consulted by the live bee tick. No live provider or full suite was run.
