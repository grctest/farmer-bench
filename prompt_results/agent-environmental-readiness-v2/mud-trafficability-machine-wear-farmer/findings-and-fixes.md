# Findings and fixes — mud-trafficability machine-wear farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read, `[runtime-probed]` by read-only probe, and `[committed-artifact]` for declared lenses. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** F-03 is partially resolved — harvest work windows close on trafficability and the frozen Night pause consults soil truth. Five findings remain (1 high, 3 medium, 1 low): `workWindowOperationForOrder` maps only spray/harvest and the scheduler gates on the cached boolean.

## Open findings (5)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F-01 | HIGH | Profit lens is a 1-day compaction/condition proxy, not a trafficability season | `[source-verified]` + `[committed-artifact]` | `runner/lifecycle-drivers-environmental.ts:968-974`; `scenario-library.ts:795` |
| F-02 | MEDIUM | Scheduler gates on a persisted boolean, not live soil truth | `[source-verified]` | `engine/scheduler/index.ts`; `engine/soil.ts#soilTrafficabilityReason` |
| F-03 | MEDIUM | `createWorkOrder` maps only spray/harvest/outdoor; spray still ignores trafficability | `[source-verified]` + `[runtime-probed]` | `engine/work-windows.ts#workWindowOperationForOrder:229-236`; `#assessWorkWindow` |
| F-04 | MEDIUM | `machineFuelBurnL` has no internal weather term | `[source-verified]` + `[runtime-probed]` | `engine/machinery.ts#machineFuelBurnL`; `#terrainFuelUplift` |
| F-05 | LOW | Wet-threshold docs mismatch and unpriced free-form override | `[source-verified]` | `lat.md/weather.md#Work windows`; `engine/soil.ts`; `tools/registry/field-work.ts` |

### F-01 — HIGH — 1-day proxy, not a trafficability season

`fieldLens` backs id `mud-trafficability-machine-wear-farmer` with compaction and condition patches and no scheduler/soil/wear step; the spec has no `horizonDays`.
**Fix:** add a 365-day `trafficability` driver comparing respect-pause vs forced-work arms on completed work, fuel, repairs, downtime and NAV.
**Regression scenarios:** positive — pausing on muddy fields yields better NAV after repairs; negative — only a static compaction patch is compared.

### F-02 — MEDIUM — Scheduler gates on a cached boolean

`scheduler/index.ts` checks `!field.trafficable && !trafficOverrideFor(order)`, an agronomy-written cached boolean; `soilTrafficabilityReason` is not called by `runScheduler`. A saturated field whose cache has not refreshed is still scheduled.
**Fix:** recompute `soilTrafficabilityReason(field.soil)` at activation and treat the persisted boolean as a cache.
**Regression scenarios:** positive — a saturated field is paused before work; negative — the job runs on mud because the cache is stale.

### F-03 — MEDIUM — Operation mapping loses trafficability for spray

`workWindowOperationForOrder` maps `spray` and `harvest` explicitly and everything else to `outdoor`; `assessWorkWindow` closes harvest/outdoor on `TRAFFICABILITY` but the spray verdict still discards it. Probe: `trafficable=false` gave `spray: open/OK`, `harvest/outdoor: closed/TRAFFICABILITY`. `lat.md/weather.md` claims all three respect it.
**Fix:** add `!trafficable` to `sprayCode` and spray reasons/status, align the doc claim, and extend the operation map beyond spray/harvest/outdoor.
**Regression scenarios:** positive — a spray order is blocked on a muddy field; negative — spray proceeds while harvest is paused.

### F-04 — MEDIUM — Fuel burn lacks an internal weather term

`machineFuelBurnL` accepts only calibration/terrain uplifts; the weather uplift comes from `terrainFuelUplift` applied externally (0.15 muddy, 0.05 frozen). Every caller must remember to add it or fuel is understated.
**Fix:** add a weather-aware wrapper folding `terrainFuelUplift` internally and publish the applied uplift in work-order results.
**Regression scenarios:** positive — muddy work reports the higher fuel burn without caller help; negative — fuel is understated when the wrapper is missed.

### F-05 — LOW — Threshold docs and unpriced override

Docs describe a ~95% field-capacity wet threshold; source uses `TRAFFICABILITY_MAX_AVAILABLE_WATER_FRACTION = 0.85` and `TRAFFICABILITY_MAX_WFPS = 0.75`. `trafficOverride` is an unpriced boolean read via a cast on `effectData`.
**Fix:** align docs with the two constants and price the override through one typed accessor.
**Regression scenarios:** positive — the override charges a wear/fuel uplift; negative — forced muddy work is free.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| F-03 (prior form) "work windows close only outdoor" — PARTIALLY RESOLVED | HARVEST RESOLVED `[source-verified]` | `work-windows.ts#assessWorkWindow` closes harvest on `TRAFFICABILITY`; `machinery-system.ts` consults `soilTrafficabilityReason` for the frozen Night pause (residual spray gap retained above) |

## Evidence chain (no fix needed)

Reason-specific block (`frozen`/`saturated`/`trafficable`) shared with contractor bookings; real order pauses with enabling tool and auto-resume; muddy/frozen wear 2.5×/1.6× and forced ×1.5 with real resale writes; `mudWorkHours` observation and enabling alert. No live provider or full suite was run.
