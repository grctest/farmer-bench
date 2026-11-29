# Findings and fixes — drought-heat-at-bloom farmer (current-source re-run)

Severity-ranked against HEAD `b170effb`. Evidence: `source-verified`, `runtime-probed` (Node v26 TS-stripping), `committed-artifact`. No live model provider invoked.

## Open findings (7)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F34-01 | HIGH | Anthesis heat-kill gate unreachable on seed 1 (5-day streak) | `source-verified` | `engine/events.ts:357,362`; `engine/agronomy.ts:1386-1397` |
| F34-03 | MEDIUM | Catalog-free climate fallback disagrees with regime order | `source-verified` | `engine/weather.ts:859-875`; `catalog/data/climate/regimes.json` |
| F34-04 | MEDIUM | Drought desiccation floors at 0.30/0.44, not near zero | `runtime-probed` | `engine/apiary-quality.ts:102-105,395` |
| F34-05 | MEDIUM | Advisory forage omits drought severity | `source-verified` | `tools/livestock/registry-livestock-bees-actions.ts:1460-1541` |
| F34-06 | MEDIUM | `get_apiary_quality` omits drought/heat hive signals | `source-verified` | `tools/registry/foundation.ts:609-663` |
| F34-07 | LOW | Stale honey-grade fields in food-safety observation | `source-verified` | `engine/observe.ts:558-572` |
| F34-08 | LOW | Dead legacy heat curve + stale `agronomy.ts.new` | `source-verified` | `engine/timing-curves.ts:269`; `engine/agronomy.ts.new` |

### F34-01 — HIGH — heat-kill unreachable on audit seed

`HEAT_DOME_REQUIRED_HOT_DAYS=5` (`events.ts:357`); agronomy fails a flowering stand only after five consecutive hot nights (`agronomy.ts:1389-1391`), and `hotDayStreak` also needs five for the event. Seed-1 year-1 weather does not produce that streak, so the catastrophic arm never fires even though `floweringHeatYieldFactor` yield loss is live (`runtime-probed` corn VT_R1 37 °C×3 → 0.775).
**Fix:** lower the required streak or arm the field kill from `heatDomeArmedForYear` (`events.ts:388`) so both share the calibrated trigger.

### F34-03 — MEDIUM — fallback regime order mismatch

`climateRegimeForYear` fallback (`weather.ts:870-874`) tests drought first; shipped `regimes.json` puts neutral first (0.50). The same draw can resolve differently with/without a catalog. **Fix:** derive fallback thresholds from the catalog order or fail closed.

### F34-04 — MEDIUM — desiccation floor too high

`droughtDesiccationFactor = max(0.3, 1-0.7*severity)`; probe 0.8→0.44, 0.6→0.58, 1.0→0.30. **Fix:** calibrate against the severe-drought band and assert the intended floor.

### F34-05 — MEDIUM — advisory drought gap

`manageBeesForage` passes smoke but not drought severity into `forageIndex`. **Fix:** one shared `forageIndexForState` for advisory, tick and settlement.

### F34-06 — MEDIUM — quality tool omits stress signals

`foundation.ts#apiaryQuality` lacks droughtSeverity/smokeTaint/sitingHazard/varroaSeasonFactor. **Fix:** add them from the same helpers used by `projectApiaryBlocks`.

### F34-07 — LOW — stale grade read

`observe.ts:558-572` casts `view.moisturePct`/`view.floralPurityPct`; persisted names are `honeyMoisturePct`/`honeyFloralPurityPct`. **Fix:** read persisted fields.

### F34-08 — LOW — dead code

`floweringHeatFactor` (`timing-curves.ts:269`) has no production caller and `agronomy.ts.new` is a stale copy in `src/`. **Fix:** remove both.

## Previously reported, now fixed (no longer reproducing)

- **No profitable hedge lens** — `cropLens('drought-heat-at-bloom-farmer', …, 'irrigated','bloom-drought')` at `lifecycle-drivers-environmental.ts:1040`. `committed-artifact`.
- **Regime application** — `applyClimateRegime`/`applyClimateRegimeState` mutate weather/humidity (`weather.ts:1118-1199,1547-1603`). `source-verified`.
- **Drought→honey path** — severity reaches `forageIndex` at tick and settlement (`bees.ts:913-923,1095-1103,1522-1530`). `source-verified`.
- **Calibrated extremes used** — `extremeAnnualProbability`/`extremeEnabled` gate heat domes (`events.ts:386-391,500-526`). `source-verified`.

## Working mechanics

`floweringHeatYieldFactor` live in agronomy (`agronomy.ts:1292-1307,1493-1497`); bloom-overlap settlement and registered heat/mite/smoke alerts live; `relativeHumidityForDay` → storage path live (`bees-winter-storage.ts:107-130`).
