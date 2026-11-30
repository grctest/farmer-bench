# Findings and fixes — weather-damage-to-panels farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** Storm/flood structure writes and NAV write-downs remain canonical, and extremes are default-enabled. Five findings remain (1 high, 1 medium-high, 2 medium, 1 low): the profit lens is a 1-day proxy, the hail swath reaches crops but not panels, and fire damage bypasses the canonical resale write.

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F-01 | HIGH | Profit lens is a 1-day power proxy, not a storm/structure season | `[source-verified]` + `[committed-artifact]` | `runner/lifecycle-drivers-environmental.ts:929-935`; `scenario-library.ts:795` |
| F-02 | MEDIUM-HIGH | Hail swath reaches crops but not panels/structures | `[source-verified]` | `engine/weather.ts#hailSwathIntensity`/`#hailDamageForField`; `engine/events.ts`; `engine/infrastructure-assets.ts#applyStructureWeatherDamage` |
| F-03 | MEDIUM | Fire structure damage bypasses the canonical valuation write | `[source-verified]` | `engine/events.ts`; `engine/machinery.ts#applyStructureConditionWrite`; `engine/scoring.ts#structureWriteDownCents` |
| F-04 | MEDIUM | No calibrated structure-damage severity band | `[source-verified]` | `engine/calibrated-weather.ts#CALIBRATED_EXTREMES`; `infrastructure-assets.ts` |
| F-05 | LOW | No effective-capacity readout for damaged energy sites | `[source-verified]` | `engine/diversified-enterprises.ts#energyCapacityFactor`; `tools/registry/diversification.ts` |

### F-01 — HIGH — 1-day proxy, not a resilience season

`powerLens` backs id `weather-damage-to-panels-farmer` with a static availability factor and patches power/lot values; it never damages a structure and has no `horizonDays`.
**Fix:** add a 365-day `panel_resilience` driver whose arms register damaging extremes, repair or protect structures, and compare NAV plus settled energy cash on seeds 1/2/3.
**Regression scenarios:** positive — a protected fleet ends the season with higher NAV after storms; negative — only a static availability factor is compared.

### F-02 — MEDIUM-HIGH — Hail swath misses panels

`hailSwathIntensity`/`hailDamageForField` are consumed only by the crop path; the event hook calls `applyStructureWeatherDamage` with no `fieldId`/`structureIds`, so it targets all structures with one event-wide severity. A field-local swath never reaches the panels.
**Fix:** compute site-level swath intensity from each energy site's `fieldId`, pass filtered `structureIds` and per-structure severity, and keep the canonical condition write.
**Regression scenarios:** positive — only fields inside the swath lose panel condition; negative — either every structure or no structure is damaged.

### F-03 — MEDIUM — Fire bypasses canonical write

The fire branch subtracts damage with a raw spread (`condition: Math.max(0, structure.condition - damage)`), while the storm path uses `applyStructureConditionWrite` which stamps `fullResaleValueCents`. Fire damage therefore falls back to a generic write-down basis.
**Fix:** call `applyStructureConditionWrite` in the fire branch and assert `condition < 100` implies a stamped resale basis.
**Regression scenarios:** positive — a fire-damaged structure carries the canonical resale basis; negative — scoring falls back to a generic basis.

### F-04 — MEDIUM — No calibrated structure band

`CALIBRATED_EXTREMES` publishes crop/outage bands only; structure loss uses private literals `MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` and a separate fire literal 25.
**Fix:** publish `structureConditionLossPct` bands and consume them in storm, flood and fire paths.
**Regression scenarios:** positive — structure loss follows the published extreme band; negative — hardcoded literals diverge from calibration.

### F-05 — LOW — No effective-capacity readout

`energyCapacityFactor` is applied at settlement, but status publishes only `capacityKw`/`conditionFactor`.
**Fix:** publish `effectiveCapacityKw = capacityKw × energyCapacityFactor(condition)` and estimated post-damage kWh.
**Regression scenarios:** positive — the agent sees surviving capacity after a storm; negative — it must recompute the factor itself.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| Storm/flood structure writes remain canonical | CONFIRMED `[source-verified]` | `infrastructure-assets.ts#applyStructureWeatherDamage` → `machinery.ts#applyStructureConditionWrite` → `scoring.ts#structureWriteDownCents` |
| Extremes default-enabled | CONFIRMED `[source-verified]` | `calibrated-weather.ts` extreme roll config and `events.ts` stage paths |
| No prior finding fully resolved | CONFIRMED `[source-verified]` | all five findings still reproduce this pass |

## Evidence chain (no fix needed)

Storm/flood paths write structure condition and resale canonically and emit NAV write-downs; settlement derates energy revenue by structure condition; observation publishes `stormDamagePct`, cause and enabling tools. No live provider or full suite was run.
