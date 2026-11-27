# Findings and fixes — zone-rollup farmer

Severity: Critical → High → Medium → Low. Every finding cites a file/symbol with live caller chain or a `--seed 1` probe actually run.

---

## F1 — High: `qDayRollup` mean-dilutes partial coverage within each zone

**Source:** `src/farmbench/engine/spatial-nutrients-spray-health.ts#qDayRollup:1208-1213` averages every cell in a zone; `grid-tick.ts#closeNightChunks:779-788` feeds all strip cells (`:706-719`). `workedFraction` is measured (`coverage.ts:92`) but not passed into the rollup.

**Runtime probe:** `pure.ts` — `[0.3,1] @10 ac` → zone 0.65 vs worked-only 0.30; field 0.965 vs 0.93.

**Fix:** add `workedCellsByZone` to `qDayRollup`, pass the rasterized work-order mask from `advanceWorkOrder` through `applyGridTickToState`, and assert the 0.30 case.

---

## F2 — Medium: zone quality is written but not observable

**Source:** `grid-tick.ts:871-891` writes `gridQuality.fields[fieldId].qDay` / `qDayByZone`; grep under `src/farmbench/tools/` finds no reader. `get_grid_status` (`grid.ts:69-74`) and `get_zone_detail` (`observability.ts:1154-1188`) omit quality fields; `buildObservation` has no zone-quality view.

**Fix:** publish `qDay`, `qDayByZone`, `nutrientQByZone` and `lastNightClosed` in those tools and in observation.

---

## F3 — Low: `cachedFieldRollup` has no production caller

**Source:** `parallel/rollup-cache.ts#cachedFieldRollup:163-...` — no caller in `src/farmbench`; `cachedZoneMean:133` is live only in `tools/registry/grid.ts:60`. `createRollupCache` is live at `grid-tick.ts:256`.

**Fix:** use it in `closeNightChunks`/`cropAssetValues` if memoization is intended, otherwise delete it and update `lat.md/spatial-realism.md#Parallel determinism and caching`.

---

## F4 — Low: older "zoneCropValues is test-only" claim is stale

**Source:** `scoring.ts#cropAssetValues:1103` calls `zoneCropValues` in production; `computeNav:757` and `scoreFarmRun:968` consume the result.

**Fix:** none to source; keep a regression test guarding the scoring call.

---

## F5 — Low: NAV delta not runtime-probed

**Source:** `nav.ts` synthetic zone stand with quality 1 vs 0.5 → `growingCrops: null` in both cases; `state2.ts` proved the quality write path but with quality 1. No tool-driven NAV delta was produced in this audit.

**Fix:** add the seeded zone-plant + Night-close + `scoreFarmRun` integration probe described in stage 8, and report the growing-crop NAV delta explicitly.

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Zone means average unworked cells (`[0.3,1] → 0.65`, not 0.30) |
| F2 | Medium | `qDayByZone`/`nutrientQByZone` not exposed by any tool |
| F3 | Low | `cachedFieldRollup` unwired; memo covers read path only |
| F4 | Low | Prior "test-only zoneCropValues" claim is stale |
| F5 | Low | No runtime-probed NAV delta from a zone-quality change |

**Blockers to the lens:** acreage weighting is correct and the rollup reaches scoring; the blocking issues are within-zone dilution (F1) and observability/evidence (F2/F5).
