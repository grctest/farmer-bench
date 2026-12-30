# Stage 7 — Spatial zones and per-zone truth

## Scope

Verify `assertFieldZones`, `FIELD_ZONES_MIN = 1`/`MAX = 6`, `ZONE_YIELD_POTENTIAL_MIN = 0`/`MAX = 200`,
`ZONE_ACRES_TOLERANCE = 0.01`, `buildFieldZonesFromSamples`/`buildFieldZonesFromPlan`,
`rollupZoneScalars`, `fieldZonesYieldFactor`, `zoneHistories` and
`realism/zone-nav.ts#zoneCropValues` are committed to state and observable through
`realism/zone-observation.ts#zoneBriefingAlerts` under `realism_v1`; absent zone keys stay
bit-identical under `standard`.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `define_management_zones` (order 115.5, phase `*`), `get_management_zones` (2878), `get_zone_detail` (1268), `get_zone_alerts` (1674), `set_variable_irrigation` (crop-animal-expansion 277) | source-verified |
| Zone bounds | pass | `field-zones.ts#FIELD_ZONES_MIN` (31)/`#FIELD_ZONES_MAX` (34), `#ZONE_YIELD_POTENTIAL_MIN` (36)/`#MAX` (38), `#ZONE_ACRES_TOLERANCE` (41); enforced by `assertFieldZones` (73) and the realism contract invariants (`invariants-advanced-systems.ts`, zones 1..6, yield 0..200) | source-verified |
| Builders | pass | `buildFieldZonesFromSamples` (315) reuses `buildManagementZones`; `buildFieldZonesFromPlan` (382); `createFieldZones` (463) validates, mirrors zone histories and writes `zones`, `zoneHistories`, `zoneSoils` | source-verified |
| Rollups | pass | `rollupZoneScalars` (254) acres-weights weedSeedbank/sprayDamage/pestLevel/diseaseLevel and per-operation progress; `fieldZonesYieldFactor` (175) returns 1 for absent zones | source-verified |
| Zone NAV | pass | `realism/zone-nav.ts#zoneCropValues` (17) returns `null` with no live zone stands (no double count); `scoring.ts` calls it first and falls back to field stands (1586) | source-verified |
| Zone histories | pass | `zoneHistories` map written by `createFieldZones` via `withFieldZoneHistories`; `zoneHistoryKey` = `fieldId:zoneId`; `rotationPenaltyForZonedStore` (521) reads it | source-verified |
| Zone briefing alerts | pass | `realism/zone-observation.ts#zoneBriefingAlerts` (53) flattens `buildZoneAlerts` with cause chains; called unconditionally in `observe-views.ts` (7597) | source-verified |
| Standard bit-identity | pass | with `field.zones` absent, `fieldZonesYieldFactor` returns 1, `buildZoneAlerts` emits nothing and `zoneCropValues` returns `null`, so standard hashes are unchanged; `invariants-advanced-systems.ts` forbids zones from the standard ruleset | source-verified |
| Settled yield per zone | pass | `crop-zones.ts#plantZone` (526) applies `yieldPotentialPct` at planting; whole-field completion uses `managementZoneYieldFactor(field.managementZones)` (`crop-completion.ts` 1061). **`fieldZonesYieldFactor` itself is a readout only** used by `describeFieldZones` (554) | source-verified |
| Acquired field zone state | **caveat** | `buy_land` / `create_lease` / `fieldForParcel` create fields with no opening zones (unlike the scenario field); the agent must call `define_management_zones`. Not a defect, but zone truth is not present until it is. | source-verified |

## Trace

- **Public tools**: `define_management_zones`, `get_management_zones`, `get_zone_detail`,
  `get_zone_alerts`, `set_variable_irrigation`, `get_field_status` (`include_zones`).
- **Handler → engine**: `createFieldZones` → `assertFieldZones` → `withFieldZoneHistories` into
  `field.zoneHistories`; `plantZone` for per-zone stands.
- **Engine mutation**: `field.zones`, `field.zoneSoils`, `field.zoneHistories`, per-zone
  `cropStand`, `yieldPotentialPct`, `progress`.
- **Scheduler / Night**: grid tick (`spatial/grid-tick.ts`) when `gridRef` exists; zone fan-out
  on mixed fields (`zone-fanout.ts`); per-zone completion commits (`zone-commit.ts`).
- **Persisted state**: `ZoneState[]` on `FieldState`, `zoneHistories`, `zoneSoils`; invariants bound
  count, ids, acres tolerance and yield 0..200.
- **Observation**: `zoneBriefingAlerts` accumulates `ZONE_*` alerts; `zoneCropValues` prices into
  the growing/perennial NAV buckets.
- **Ledger / NAV**: `zoneCropValues` → `scoring.ts` growing/perennial buckets; no direct posting.
- **Exact symbols**: `engine/field-zones.ts#assertFieldZones`, `#buildFieldZonesFromSamples`,
  `#buildFieldZonesFromPlan`, `#rollupZoneScalars`, `#fieldZonesYieldFactor`, `#createFieldZones`,
  `#describeFieldZones`; `engine/realism/zone-nav.ts#zoneCropValues`;
  `engine/realism/zone-observation.ts#zoneBriefingAlerts`.

## Status

**Functional in source with scope caveats.** Zone commit, bounds, rollups, zone NAV and zone alerts
are live and standard-safe. A parcel acquired after opening starts with no zone layout, and the named
readout `fieldZonesYieldFactor` is not itself on the settlement path (settlement uses the per-zone
stand factor and `managementZoneYieldFactor`). L-04 (history-mirror lag) remains open. Runtime not
re-probed.
