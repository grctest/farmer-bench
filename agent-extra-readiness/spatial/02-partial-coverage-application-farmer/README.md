# Partial-coverage application farmer — readiness audit index

Scope: one narrow systems lens — **does a half-field application burn locally, spread pests, and respect buffers through the public tool surface and a 365-day season?** The audit runs fixed `--seed 1` dispatcher probes under both `standard` and `realism_v1`, traces every named helper to a live caller (or proves it has none), and checks whether a worked mask, a doubled per-acre rate, drift, hail, and setbacks actually reach settlement. It does not audit broad profitability, varieties, grain marketing, livestock, irrigation hardware, tillage timing, succession, or owner life. Research and docs only: no `src/`, `tests/`, `lat.md/`, or code was modified and nothing was committed.

## Probe setup

All observed values below were produced by actually running the repository with the repaired Bun (`export PATH="/workspace/.tools:$PATH"`, Bun 1.4.4) and `FARMBENCH_DATA_DIR=/tmp/opencode/probe-spatial-02`. Probe scripts live in `/tmp/opencode/probe-spatial-02/` (outside the repo) and import the live tree by absolute path; no source file was touched. No live model provider was invoked. The workspace was parseable throughout, so no mirror was needed. Probe scripts: `p01-orientation.ts`, `p02-deposit.ts` (+ `p02b-args.ts`, `p02c-inventory.ts`), `p03-spray-manure-weather.ts`, `p04a-spray.ts`, `p05-season.ts`, `p06-callers.ts`.

Probes actually executed:

| Probe | Command | Observed result |
|---|---|---|
| Environment check | `bun run farmbench smoke --seed 1` | `smoke_completed`, 4 phases advanced, no mechanics |
| Default no-op year | `bun run farmbench run --seed 1` | 1460 steps, `finalHash 8a648f99…`, `navCents 19359296` |
| CLI surface | `bun run farmbench run --help` | `--ruleset <standard\|realism_v1> --cellM <1\|5\|10>` supported; no partial-coverage tool |
| Orientation (seed 1) | `p01-orientation.ts` | `standard`: 0 zones, `gridRef:null`; `realism_v1`: **1 zone Z-01@40ac**, grid 20×81@10 m; observation has no coverage/setback/drift keys; `get_zone_status` → `UNKNOWN_TOOL` |
| Tool inventory | `p01` `toolNames` | `fertilise_field`, `spray_field`, `apply_lime`, `apply_manure`, `get_zone_detail`, `get_management_zones`, `get_drift_risk`, `get_spray_stop_status`; no zone-splitting/coverage tool |
| Coverage raster | `p02` `A2_rasterHalf` | half-width pass over 100 cells → 50 newly worked, `workedFraction 0.5` |
| Two-zone kernel | `p02` `A_twoZoneKernel` | 421.6 lb/ac to `Z-WORK` only: N 95→567.55, clean zone stays 95; burn 0.80 vs 1.0; 1 log line |
| Half-field at 2× rate | `p02` `B_half-double` | order 20/40 ac @ 843.2 lb/ac, `coverage.doneAcres 20`, but **zone N delta 945.102** to whole 40-ac Z-01; log rate 843.2 |
| Full-field at 1× rate | `p02` `B_full-single` | order 40/40 ac @ 421.6 lb/ac → **zone N delta 472.551**; exactly half the half-pass deposit |
| Spray kernel | `p03` `A_sprayDamage` | 2.5 L/ac → damage 0; 6 L/ac → 0.36; 10 L/ac → cap 0.5 |
| Two-zone spray | `p03` `B_zoneSpray` | over-rate damage 0.36 in worked zone, 0 in clean zone; deposit 6 L/ac logged |
| Pest spillover | `p03` `C_pestSpillover` | neighbour pressure 0.1 → 0.105 on draw 0.01; unchanged on draw 0.99 |
| Setback predicate | `p03` `D_buffersDriftWeather` | `bufferMaskBlocked(5,15)=true`, `(50,15)=false` — works as a pure function |
| Drift helper | `p03` `D_buffersDriftWeather` | calm → 0 loss; 8 m/s → 0.417 loss, 2.5 L/ac downwind deposit |
| Field weather / hail | `p03` | day 60 wind 4.2 m/s, hail swath active (peak 0.99); day 200 swath inactive |
| Zone manure helper | `p03` `E_zoneManure` | worked zone +0.464 N / +0.02 OM with `setbackBreach:true`, efficacy 0.5 — but helper has **no caller** |
| Setback reads | `p03` `F_tools` | opening field `distanceToWaterM/WellM/HouseM` all absent; `get_drift_risk` exposes neighbours, no buffer geometry |
| Dispatcher spray | `p04a-spray.ts` | `spray_field` 20 ac @ 6 L/ac on Z-01 → `zoneSprayDamage 0.36`, log `deposit 6` with **no drift/downwind fields**, `coverage.doneAcres 20` |
| Helper caller scan | `p06-callers.ts` | `applyManureToZones`, `bufferMaskBlocked`, `zoneLabelCheck`, `spatialNutrientSprayThresholdTable`, `applyCropNutrientUptakeToCell`, `qDayForCell` = **0 non-definition callers**; `workedFraction` only at `work-orders.ts:876` |
| Tool-driven year | `p05` (invokeTool `end_phase` ×1460) | stalls at reflection: clock tick 974/978, day 244/245 |
| Engine year | `p05` (`endPhase` ×1460) | 1460 ticks, no error; zone N 1040.10 and sprayDamage 0.36 persist; 2 zone-application logs; NAV 19.36M (standard) vs 12.68M (realism) |

## Stage documents

1. [Orientation](01-orientation.md) — what the agent sees (zones, acreage, setback geometry, enabling tools) before a half-field pass.
2. [Coverage truth](02-coverage-truth.md) — rasterizing a half pass and whether the worked mask reaches the application.
3. [Local nutrient deposit](03-local-nutrient-deposit.md) — doubled-rate fertilize on half a field; N/P/K and local burn.
4. [Manure and buffers](04-manure-and-buffers.md) — `applyManureToZones`, `bufferMaskBlocked`, and setback enforcement on a partial pass.
5. [Spray damage and pests](05-spray-damage-and-pests.md) — local over-rate burn and zone-to-zone pest movement.
6. [Weather coupling](06-weather-coupling.md) — field weather, downwind drift and hail day effects on the local spray.
7. [Live callers](07-live-callers.md) — every named helper traced from tool/work order to settlement, or shown dead.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and whether the guarantee changes an outcome.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — a 20/40-acre pass at 2× rate deposits 945.1 kg/ha N across the whole 40-acre zone (vs 472.6 for 40/40 acres at 1×): `workedFraction` never enters the application, so the clean half does not stay clean.
2. **Critical** — `applyManureToZones` and `bufferMaskBlocked` have zero live callers; the live `apply_manure` tool writes only `field.soil`, so manure partial coverage and per-cell setbacks do not exist.
3. **High** — zone nutrient deposits and zone spray/pest truth are write-only: `applyCropNutrientUptakeToCell`/`qDayForCell` are dead and agronomy reads `field.soil`/`field.sprayDamage`, so local burn never changes crop quality or NAV.

## Documentation grounding

Design intent read in section 1: all non-test `lat.md/*.md` files plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Primary anchors: `lat.md/spatial-internals.md#Cell nutrient and spray health`, `lat.md/spatial-internals.md#Coverage masks`, `lat.md/weather.md#Field weather`, `lat.md/scheduler.md#Coverage and zones`, `lat.md/scheduler.md#Coverage encoding and zone commits`, `lat.md/simulation.md#Phase clock`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/spatial-realism.md#Field zones`, `lat.md/engine-support.md#Zone commits and spatial health`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/agent-readiness.md#Extra audit prompt families`.
