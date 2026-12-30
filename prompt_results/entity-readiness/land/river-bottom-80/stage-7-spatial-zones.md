# Stage 7 — Spatial zones and per-zone truth

## Scope

Verify `assertFieldZones`, `FIELD_ZONES_MIN = 1` / `MAX = 6`, `ZONE_YIELD_POTENTIAL_MIN = 0` / `MAX = 200`, `ZONE_ACRES_TOLERANCE = 0.01`, `buildFieldZonesFromSamples`/`buildFieldZonesFromPlan`, `rollupZoneScalars`, `fieldZonesYieldFactor`, `zoneHistories`, `zoneCropValues`, and observation through `zoneBriefingAlerts`; absent zone keys stay bit-identical under standard.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
|---|---|---|---|
| Bounds | `FIELD_ZONES_MIN = 1`, `FIELD_ZONES_MAX = 6`, `ZONE_YIELD_POTENTIAL_MIN = 0`, `MAX = 200`, `ZONE_ACRES_TOLERANCE = 0.01` | `engine/field-zones.ts` lines 31–41 | source-verified |
| Validator | `assertFieldZones` (73) checks count, ids, acre sum tolerance, yield potential bounds | `engine/field-zones.ts` | source-verified |
| Builders | `buildFieldZonesFromSamples` (315) / `buildFieldZonesFromPlan` (382) | `engine/field-zones.ts` | source-verified |
| Commit | Zone commits persist zones + `zoneHistories` + `zoneSoils` | `engine/field-zones.ts` lines 480–522; `crop-zone-commit.ts` | source-verified |
| Read rollup | `rollupZoneScalars` (254) and `fieldZonesYieldFactor` (175) feed `describeFieldZones` (`get_zones`) | `engine/field-zones.ts` lines 530–560; `tools/registry/advanced-systems.ts:2860` | source-verified |
| Per-zone yield effect | `yieldPotentialPct` applied in crop-zones (`(yieldPotentialPct ?? 100)/100`) and zone agronomy | `engine/crop-zones.ts` lines 526, 1796, 1809 | source-verified |
| Zone NAV | `zoneCropValues` values per-zone stands, fallback to field stand; called in `navCore` | `engine/realism/zone-nav.ts#zoneCropValues`; `scoring.ts` line 1586 | source-verified |
| Zone alerts | `zoneBriefingAlerts` flattened into observation alerts (called unconditionally from `observe-views.ts` line 7597) | `engine/realism/zone-observation.ts#zoneBriefingAlerts`; `observe-views.ts` | source-verified |
| Zone invariant | realism contract asserts 1..6 zones, unique ids, acre sum ≤ field + 0.01, yield potential 0..200 | `state/invariants-advanced-systems.ts#assertRealismContracts` (line 396–470) | source-verified |
| Standard bit-identity | `zoneCropValues` returns null when no zone stands → scoring falls back to field stand; absent zone keys do not enter standard output | `realism/zone-nav.ts` header; `scoring.ts` | source-verified |

## Trace

- **Public tools**: `get_zones` (`describeFieldZones`), zone-scoped field work (`plant_field`/`spray_field`/`harvest_field` with `scope`), `get_field_status` with `include_zones` default true.
- **Availability**: all under `TOOL_REGISTRY`; zone fanout is used on heterogeneous fields (`zone-fanout.ts`).
- **Handler → mutation**: zone plant/commit writes `zones[]`, `zoneHistories`, `zoneSoils`; `get_zones` reads only.
- **Scheduler**: zone commits / zone agronomy paths write per-zone stand quality; grid tick runs on every zoned field with a gridRef.
- **Persisted state**: zones, per-zone soil, zone histories; `assertRealismContracts` validates at state boundary.
- **Observation**: `zoneBriefingAlerts` publishes cause chains and enabling tools; `get_field_status` publishes zone rows (yieldPotentialPct, classes).
- **Ledger/NAV**: `zoneCropValues` contributes growing/perennial NAV only when zone stands exist; otherwise the field stand is valued (no double count).

## Status

**Functional in source.** Zone truth is committed, invariantly bounded, valued into NAV, and surfaced. Note: `fieldZonesYieldFactor`/`rollupZoneScalars` are read-side readers only; the live yield multiplier is `zone.yieldPotentialPct` in crop-zones. Runtime not re-probed.
