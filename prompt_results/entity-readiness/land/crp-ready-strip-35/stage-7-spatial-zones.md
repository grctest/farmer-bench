# Stage 7 — Spatial zones and per-zone truth

## Scope

Zone contracts, builders, rollups, zone-history storage, zone NAV and zone briefing alerts for `crp_ready_strip_35`.

## Audit frame

Seed `"1"`, ruleset `realism_v1`, canonical standard opening, 365-day horizon. Source-only; no dispatcher probe.

## Trace

| Gate | Result | Exact source / evidence | Class |
|---|---|---|---|
| Exposed | Pass | `define_management_zones` (`src/farmbench/tools/registry/advanced-systems.ts:2776`, domain `management_zones`, phase `*`, explicit schema requiring `fieldId`; exactly one of `plan`/`samples`; 1–6 zones). `get_management_zones` and `get_zone_detail` expose the persisted layout. | source-verified |
| Bounds | Pass | `field-zones.ts` defines `FIELD_ZONES_MIN = 1`, `FIELD_ZONES_MAX = 6`, `ZONE_YIELD_POTENTIAL_MIN = 0`, `ZONE_YIELD_POTENTIAL_MAX = 200`, `ZONE_ACRES_TOLERANCE = 0.01`; both the explicit handler parser and `assertFieldZones` enforce them. | source-verified |
| Builders | Pass | `buildFieldZonesFromSamples` uses the quantile splitter from `soil-variable-rate.ts` and computes deterministic `Z-01..Z-06` ids; `buildFieldZonesFromPlan` validates an explicit plan. Both are used by the zone creation path. | source-verified |
| Commit | Pass | `createFieldZones` writes `zones`, per-zone soils (`zoneSoils`), seeded `zoneHistories` and mirrored field history; the write is atomic. | source-verified |
| Yield factor | Pass | `fieldZonesYieldFactor` returns 1 when zones are absent and an acre-weighted 0–2 factor otherwise. The per-zone `yieldPotentialPct` is also folded into the planted zone stand's `yieldPotentialPerAcre` at `crop-zones.ts:526`, so the settlement yield uses one authority. | source-verified |
| Rollups | Pass | `rollupZoneScalars` computes acre-weighted optional scalars and per-operation progress; `rollupSoilWeighted` averages soil fields and retains the dominant texture. | source-verified |
| Zone history | Pass with caveat | `zoneHistories` persists per-zone 4-season records and merges into field history; completion-time `mirrorHarvestZoneHistories` writes the current harvest into the zone series immediately. The zoned rotation-quality credit omission is CRP-08. | source-verified |
| Zone NAV | Pass | `realism/zone-nav.ts#zoneCropValues` prices zoned growing/perennial stands and is called by `scoring.ts#cropAssetValues`. It returns `null` with no live zone stands, allowing the field stand fallback and preserving no-double-count/no-zone behavior. | source-verified |
| Observation | Pass | `zoneBriefingAlerts` is fanned into `buildObservation` (`observe-views.ts:7597`) and surfaces zone stress/pen alerts with cause chains; `get_zone_detail` / `get_field_status` expose zone rows. | source-verified |
| Standard compatibility | Source-supported | Optional `zones`, `zoneSoils` and `zoneHistories` are omitted when absent; zone readers return identity/null rather than writing new keys. No zone-specific NAV is added when no zone stands exist. | source-verified |
| Invariants | Pass | `assertRealismContracts` / `assertFieldZones` enforce id uniqueness, acres within tolerance, yield range and bounded scalars; zone histories are bounded by `assertHistoryAndGradedLots`. | source-verified |

## Outcome

**Functional with caveat.** The zone pipeline is fully wired into planting, persistence, observation and NAV. The only zone-specific open issue is the missing legume quality credit (CRP-08).

## Findings referenced

CRP-08.
