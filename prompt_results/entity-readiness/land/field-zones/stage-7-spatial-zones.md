# Stage 7 — Spatial zones and per-zone truth

## Verdict

**Partially functional.** The zone contract, builders, roll-ups, per-zone stands and zone NAV
reader are committed and observable. `zoneSoils` is not advanced daily, `zoneSpray` is never
written, and `rollupSoilWeighted` is unwired, so zone truth does not fully reach field-level
consumers.

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Zone shape validation | `field-zones.ts#assertFieldZones` | source-verified | re-validates id, acres, slope, drainage, yield potential, weeds, pest/disease, progress |
| Zone constants | `FIELD_ZONES_MIN`/`MAX`, `ZONE_YIELD_POTENTIAL_MIN`/`MAX`, `ZONE_ACRES_TOLERANCE` | source-verified | `1`/`6`, `0`/`200`, `0.01` |
| Zone construction | `field-zones.ts#buildFieldZonesFromSamples`/`#buildFieldZonesFromPlan`, `#createFieldZones` | source-verified | single atomic writer; see stage 2 |
| Scalar roll-up | `field-zones.ts#rollupZoneScalars`, `#fieldZonesYieldFactor` | source-verified | called by `describeFieldZones` (get_management_zones) |
| Per-zone stands | `crop-zones.ts#plantZone`, `#advanceAllZones`, `#harvestZone` | source-verified | live: agronomy advances; harvest settles |
| Zone histories | `field-history.ts#withFieldZoneHistories` | source-verified | mirrored from zone harvest contributions |
| Zone NAV | `realism/zone-nav.ts#zoneCropValues` | source-verified | called by `scoring.ts#cropAssetValues` (`:1586`), returns null when no zone stands |
| Zone alerts | `realism/zone-observation.ts#zoneBriefingAlerts` | source-verified | called by `observe-views.ts:7597`; builds from `zone-observability.ts#buildZoneAlerts` |
| Per-zone spray truth | `field-state.ts#zoneSpray` | source-verified | declared, read in `work-order-label-checks.ts:436`, **never written** |
| Per-zone soil roll-up | `field-zones.ts#rollupSoilWeighted` | source-verified | **0 production callers** |
| Zone observation soil water | `observe.ts:6179` (`zone.soilWaterMm`) | source-verified | property is not declared on `ZoneState` |
| Zone grid truth | `spatial/grid-tick.ts#gridTickEnabled`, `zoneSoilRowsForField` | source-verified | grid mirrors `zoneSoils` pH/OM per strip row |

## End-to-end trace

- **Public tools / actions / schemas** — `define_management_zones`, `get_management_zones`,
  `get_zone_detail`, `get_field_status` (`include_zones`), `plant_field`/`spray_field`/`harvest_field`
  with `zoneId`/`zones[]`.
- **Registration and availability predicate** — all phase `*` or interactive, no domain
  prerequisite; alias keys (`zone_id`, `zoneIds`) come from `TOOL_ARG_ALIASES`.
- **Handler** — `plantZone` validates the stand (`validateZonePlant`), sets zone stand and
  yield-potential-scaled population; `advanceAllZones` advances each zone from its own stand and
  `zoneSoils`; `harvestZone` mints one lot per zone.
- **Engine mutation** — `crop-zone-commit.ts#writeZonePlots` writes `zoneSoils` and
  `zoneApplicationLogs`; `zoneSpray` is not written; `createFieldZones` derives new `zoneSoils`
  from `field.soil`.
- **Scheduler / Night caller** — agronomy's `createAgronomySystem` runs `advanceAllZones`
  (`agronomy.ts:2156`); `harvestZone` runs from the harvest work-order completion
  (`crop-zone-commit.ts` / `scheduler/index.ts`).
- **Persisted state and invariants** — `field.zones`, `zoneSoils`, `zoneHistories`,
  `zoneApplicationLogs`; re-checked by `assertRealismContracts` and `assertHistoryAndGradedLots`.
- **Observation / alert** — `buildObservation` prepends `zones[]` per field with
  `weightSharePct`, `standStage`, `gddAccrued`/`gddTarget`, `status`, `history`;
  `zoneBriefingAlerts` flattens critical `ZONE_STRESS_ALERT` cause chains into briefing lines.
- **Ledger / NAV settlement** — `zoneCropValues` returns `{ growing, perennial }` summed per zone
  stand with `gridQuality.qDayByZone` scaling; `computeDetailedNav` attaches `zoneGrowingLines`.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass for stands and harvest; partial for soil/spray state |
| Effective | partial — `zoneSpray` absent, `zoneSoils` not rolled to field, water not advanced |
| Observable | pass for stands, histories, alerts; partial for per-zone water/soil |
| Settled / durable | pass for zone object and histories; water state is stale between commits |
| Repeatable / economical | not re-probed |

## Findings

- **F-02** (High) — `zoneSpray` is never written, so per-zone annual rate tracking and per-zone
  PHI/REI state are not persisted for label checks.
- **F-01** (High) — `rollupSoilWeighted` unwired; zone soil never reaches field soil/NAV.
- **F-04** (Medium) — zone water is not advanced daily; `zone.soilWaterMm` is undeclared.
- **F-09** (Low) — `zoneBriefingAlerts` only fires on `ZONE_STRESS_ALERT`/`PEN_HEALTH_ALERT`/
  `WITHDRAWAL_ACTIVE` sources; zone soil-spray/rate advisories are not represented there.

