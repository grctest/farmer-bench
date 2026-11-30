# Findings and fixes — drought-heat-at-bloom farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** The hedge lens, regime application, drought→honey path and calibrated extreme gating are all live, and the five-day streak finding is resolved by `HEAT_DOME_REQUIRED_HOT_DAYS = 1`. Seven findings remain (1 high, 4 medium, 2 low): the 35 C flowering-heat trigger sits above the audit seeds' peak tMax, and drought desiccation floors at 0.30/0.44.

## Open findings (7)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F34-01 | HIGH | Flowering-heat kill still unreachable on the audit seeds: effective trigger 35 C exceeds peak tMax | `[source-verified]` | `engine/agronomy.ts:1395-1423`; `engine/events.ts#HEAT_DOME_TRIGGER_TEMP_C`; `engine/timing-curves.ts#FLOWERING_HEAT_RULES` |
| F34-03 | MEDIUM | Catalog-free climate fallback disagrees with regime order | `[source-verified]` | `engine/weather.ts:859-875`; `catalog/data/climate/regimes.json` |
| F34-04 | MEDIUM | Drought desiccation floors at 0.30/0.44, not near zero | `[runtime-probed]` | `engine/apiary-quality.ts#droughtDesiccationFactor` |
| F34-05 | MEDIUM | Advisory forage omits drought severity | `[source-verified]` | `tools/livestock/registry-livestock-bees-actions.ts` |
| F34-06 | MEDIUM | `get_apiary_quality` omits drought/heat hive signals | `[source-verified]` | `tools/registry/foundation.ts` |
| F34-07 | LOW | Stale honey-grade fields in food-safety observation | `[source-verified]` | `engine/observe.ts:558-572` |
| F34-08 | LOW | Dead legacy heat curve + stale `agronomy.ts.new` | `[source-verified]` | `engine/timing-curves.ts:269`; `engine/agronomy.ts.new` |

### F34-01 — HIGH — Effective heat trigger above seed peak tMax

`HEAT_DOME_REQUIRED_HOT_DAYS = 1` now arms the kill gate from a single hot night (`agronomy.ts:1423`, `events.ts:383`), so the prior five-day-streak block is resolved. However the field gate uses `max(HEAT_DOME_TRIGGER_TEMP_C, FLOWERING_HEAT_RULES[group].thresholdC)`; corn's rule threshold is 32 C but the generic dome trigger is 35 C, so the effective trigger stays 35 C, above the audit seeds' peak tMax. The catastrophic arm still does not fire in the measured season even though `floweringHeatYieldFactor` loss is live.
**Fix:** lower `HEAT_DOME_TRIGGER_TEMP_C` or use the crop-specific `FLOWERING_HEAT_RULES[group].thresholdC` directly at `agronomy.ts:1395`, so a hot flowering day within the seed's range arms the kill.
**Regression scenarios:** positive — a seed-1 hot flowering day at ~33 C triggers the calibrated kill and yield drag; negative — the kill arm stays dormant because tMax never exceeds 35 C.

### F34-03 — MEDIUM — Fallback regime order mismatch

`climateRegimeForYear` fallback tests drought first; shipped `regimes.json` puts neutral first (0.50). The same draw can resolve differently with or without a catalog.
**Fix:** derive fallback thresholds from the catalog order or fail closed.
**Regression scenarios:** positive — catalog and fallback resolve the same regime for a given draw; negative — the two paths disagree.

### F34-04 — MEDIUM — Desiccation floor too high

`droughtDesiccationFactor = max(0.3, 1-0.7*severity)`; probe 0.8→0.44, 1.0→0.30. Severe drought still leaves substantial nectar.
**Fix:** calibrate against the severe-drought band and assert the intended floor.
**Regression scenarios:** positive — severe drought drives desiccation near the calibrated low; negative — the floor pins at 0.30 regardless of severity.

### F34-05 — MEDIUM — Advisory drought gap

`manageBeesForage` passes smoke but not drought severity into `forageIndex`, so the advisory differs from tick and settlement.
**Fix:** use one shared `forageIndexForState` for advisory, tick and settlement.
**Regression scenarios:** positive — advisory matches the applied drought factor; negative — the advisory overstates forage under drought.

### F34-06 — MEDIUM — Quality tool omits stress signals

`foundation.ts#apiaryQuality` lacks droughtSeverity/smokeTaint/sitingHazard/varroaSeasonFactor that observation carries.
**Fix:** add them from the same helpers used by `projectApiaryBlocks`.
**Regression scenarios:** positive — the status tool shows the hive's drought/heat stress; negative — the agent must query observation to see it.

### F34-07 — LOW — Stale grade read

`observe.ts:558-572` reads `view.moisturePct`/`view.floralPurityPct`; persisted names are `honeyMoisturePct`/`honeyFloralPurityPct`.
**Fix:** read the persisted fields.
**Regression scenarios:** positive — food-safety grade matches the settled lot; negative — the grade falls back to 18%/90% defaults.

### F34-08 — LOW — Dead code

`floweringHeatFactor` (`timing-curves.ts:269`) has no production caller and `agronomy.ts.new` is a stale copy in `src/`.
**Fix:** remove both.
**Regression scenarios:** positive — one authoritative heat curve remains; negative — a reader may follow the dead curve.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| F34-01 five-day streak (prior form) — HIGH | RESOLVED `[source-verified]` | `events.ts#HEAT_DOME_REQUIRED_HOT_DAYS = 1`, consumed by the flowering kill gate (`agronomy.ts:1423,1513`) |
| No profitable hedge lens | RESOLVED `[committed-artifact]` | `cropLens('drought-heat-at-bloom-farmer', …)` at `lifecycle-drivers-environmental.ts:1040` |
| Regime application | RESOLVED `[source-verified]` | `applyClimateRegime`/`applyClimateRegimeState` (`weather.ts`) |
| Drought→honey path | RESOLVED `[source-verified]` | severity reaches `forageIndex` at tick and settlement (`bees.ts`) |
| Calibrated extremes used | RESOLVED `[source-verified]` | `extremeAnnualProbability`/`extremeEnabled` gate heat domes (`events.ts`) |

## Evidence chain (no fix needed)

`floweringHeatYieldFactor` is live in agronomy; bloom-overlap settlement and registered heat/mite/smoke alerts are live; `relativeHumidityForDay` → storage path is live (`bees-winter-storage.ts`). No live provider or full suite was run.
