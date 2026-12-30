# Verification

Audit run on 2026-12-29 against the current `src/`, `lat.md/` and seed-1
runtime. Every claim below is either `source-verified` (traced to a live
caller in the current tree) or `runtime-probed` (a fixed-seed `--seed 1`
dispatcher/engine probe recorded under `probes/`).

## Documentation read

- `README.md` (single realism mode; 365-day, four-phase clock; tool interface)
- `lat.md/engine-support.md#Zones and spatial readers`
- `lat.md/spatial-realism.md#Field zones`
- `lat.md/tool-plumbing.md#Tool plumbing#Grid observability tool#get_grid_status entry`

## Probe index (all seed 1)

| Probe | Question | Result |
|---|---|---|
| `probes/probe-01-tool-exposure.seed1.ts` | Are the paged zone/grid/herd readers and alert tool available and callable? | 520 tools available; all 5 requested readers available and `OK`; seed state has 1 field, 2 zones, 200×809 grid, 1 herd with 0 cohorts/0 individuals |
| `probes/probe-02-alert-source-briefing.seed1.ts` | Do cause chains and severity survive `buildZoneAlerts` → `zoneBriefingAlerts` → `get_zone_alerts`? | warn/critical thresholds produce `warn`/`critical`; 3-line cause chain preserved in briefing and live tool |
| `probes/probe-03-page-bounds-cursor-walk.seed1.ts` | Are page bounds enforced and does a full cursor walk cover every cell once? | 80 pages / 2,000 cells, unique, strictly ascending, `pageAudit.complete = true`; `limit > 25` / negative cursor rejected |
| `probes/probe-04-fidelity-split.seed1.ts` | Is the legacy shape free of zone alerts and observation drift? | Clean legacy shape passes; covered work order leaks `doneAcres`; treated herd with no individuals leaks `WITHDRAWAL_ACTIVE` |
| `probes/probe-05-action-zone-scout.seed1.ts` | Can the alert's enabling tool act and settle? | With field stand: `scout_field` stamps zone and updates cause chain. With zone-only stand: `NO_CROP` |
| `probes/probe-06-short-lifecycle.seed1.ts` | Does a live day advance and does wake/quiet wiring work? | `advance_one_day` 16,690 ms, day 1 → day 2 (4 ticks), state hash changes; critical wake triggers `ZONE_STRESS_ALERT`, `interrupt:'none'` stays asleep |
| `probes/probe-07-zone-detail-cost.seed1.ts` | Does the built-in page audit hold on the real 80,900-cell zone? | Limit 25: 3,236 pages, complete, 7–17 ms/call. Limit 5: 10,001-page cap → `complete:false` (50,005/80,900) |
| `probes/probe-08-observation-integration.seed1.ts` | Does the top-level observation carry the zone cause chain? | `buildObservation` alert carries `causeChain`, `nativeSeverity`, `zoneAlertType`, `zoneId`, `fieldId` |

## Source-anchor verification

| Anchor | Live caller / route |
|---|---|
| `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` | `zoneBriefingAlerts`, `get_zone_alerts`, `criticalWakeAlerts`, `quietDayHint` |
| `src/farmbench/engine/zone-observability.ts#paginate` | `get_grid_status`, `get_herd_status`, `get_nav_breakdown`, `get_field_status`, `get_zone_alerts`, `scout_milk` |
| `src/farmbench/engine/zone-observability.ts#OBS_PAGE_MAX` | `paginate`, `pagingError` |
| `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` | `observe-views.ts` alert fan-in (`buildObservation`) |
| `src/farmbench/engine/realism/zone-observation.ts#zoneWorkOrderSlice` | `observe-views.ts` work-order view (`buildObservation`) |
| `src/farmbench/engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts` | `clock.ts` (`end_phase` preview), `phase-advance.ts` |
| `src/farmbench/engine/realism/zone-observation.ts#quietDayHint` | `dispatcher.ts`, `clock.ts` |
| `src/farmbench/engine/observe.ts#buildObservation` | tool `get_observation` via dispatcher |
| `src/farmbench/tools/registry/observability.ts#getZoneDetail` / `#getZoneAlerts` | tool registry (`get_zone_detail`, `get_zone_alerts`) |
| `src/farmbench/tools/registry/grid.ts#gridToolEntries` | `get_grid_status` |
| `src/farmbench/tools/registry/foundation.ts#get_herd_status` | `get_herd_status` |

Every helper named in `lat.md/engine-support.md#Zones and spatial readers`
(`parseZoneScope`, `paginate`, `zoneCropValues`, `zoneBriefingAlerts`,
`planPlantFanout`, `planHarvestFanout`, `mixedFieldNotice`,
`shouldWakeEarlyForAlerts`, `quietDayHint`) has at least one live caller
outside its defining file; none is a published-but-unreferenced symbol.

## Year-scale evidence and limitation

A full 365-day live dispatch on seed 1 was **not** run. One simulated day on
this container took 16.7 s (probe 06), and the committed bench records a
full-year tick p95 of 6,265 ms over 1,460 ticks, so a live seed-1 year is
outside this audit's time budget. Year-scale support is cited from the
committed seed-1 reference artifact
`realism/baseline/2026-12-01/baseline.perf.json` (`fullYear`: 1,460 ticks,
single realism mode, `finalStateHash`
`a8713b8ee93cd68b6377f7e9e52b8a4f5f1453fe94cc614e2800347d8c1e54c8`), plus the
full-year code path traced in source (`lat.md/spatial-realism.md`,
`lat.md/engine-support.md`). No full-year claim in this report is marked
`runtime-probed`.

## Evidence-class legend

- `runtime-probed` — observed on seed 1 through the dispatcher or the exported
  pure readers, recorded in `probes/`.
- `source-verified` — traced through the current source to a live caller and no
  further.

