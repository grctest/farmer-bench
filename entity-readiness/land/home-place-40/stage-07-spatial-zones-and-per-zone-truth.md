# Stage 07 — Spatial zones and per-zone truth

Entity: **home place 40** (`home_place_40`). Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: catalog opening from `buildStartingState`, four phases, 365-day horizon, 4-season history bound; no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

**Stage verdict: Partially functional**. Stage-specific findings: F-05.

## Evidence matrix

| # | Claim checked | Source (file#symbol) | Evidence class | Result |
|---|---------------|----------------------|----------------|--------|
| 1 | FIELD_ZONES_MIN=1/MAX=6, ZONE_YIELD_POTENTIAL_MIN=0/MAX=200, ZONE_ACRES_TOLERANCE=0.01 | `engine/field-zones.ts (named constants)` | source-verified | PASS |
| 2 | assertFieldZones enforced at opening | `engine/scenario.ts#attachRealismZonesToField/#buildSingleZoneForField` | source-verified | PASS |
| 3 | zoneCropValues reaches NAV without double count | `engine/realism/zone-nav.ts#zoneCropValues; scoring.ts#cropAssetValues` | source-verified | PASS |
| 4 | zoneBriefingAlerts live under realism_v1 and empty in standard | `engine/realism/zone-observation.ts#zoneBriefingAlerts; zone-observability.ts` | source-verified | PASS |
| 5 | createFieldZones exists | `n/a` | source-verified | FAIL — symbol absent |
| 6 | buildFieldZonesFromSamples/Plan have live callers | `engine/field-zones.ts (named symbols)` | source-verified | FAIL — advisory only |

## Full trace — TOOL_REGISTRY → schema → availability → handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants

1. TOOL_REGISTRY: get_management_zones/get_zone_detail/get_zone_alerts are read-only; no zone commit tool.
2. Schema: zoneId/zoneIds/zone_rates aliases admitted by closed schemas.
3. Availability: realism_v1 seeds zones at opening; standard omits zone keys.
4. Handler: absent zone-commit handler; observation tools read field.zones.
5. Engine mutation: scenario seeding writes zones/zoneSoils; no runtime commit path.
6. Scheduler/Night: zone crop stands settle through grid/night passes.
7. Observation: zoneWorkOrderSlice in observe-views; zoneBriefingAlerts in observations.
8. Ledger/NAV: zoneCropValues values zone stands first, falls back to field stand.
9. Invariants: no zone-history invariant; assertFieldZones validates bounds at commit.

## Entity-specific notes
buy_land(home_place_40) -> ALREADY_HELD; sell_land -> VALIDATION_ERROR (not owned). home_yard is read by water-rights.ts#parcelSupportsIrrigation; shed/hopper are catalog-only labels.
Zone truth is real state and reaches NAV/observation, but the agent cannot create or roll it back.

## Stage findings

- **F-05** (High) — Zone builders and createFieldZones are absent or caller-free

See `../findings-and-fixes.md` for severity, exact fix and positive/negative regression scenarios. No runtime success is claimed; runtime-probed evidence is absent by operator instruction.
