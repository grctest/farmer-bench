# Stage 7 — Spatial zones and per-zone truth

Run identity: `seed = "1"`, `rulesetId = "realism_v1"`, opening scenario `standard`, horizon 365 days. Evidence class: **source-verified** (no probe run).

Note: `RulesetId` is currently the single literal `'realism_v1'` (`state/advanced-systems-state.ts:18`); the historical `standard` ruleset is no longer a valid run configuration, so the "absent zone keys bit-identical under standard" clause is cross-checked as a state-shape property (fields without `zones` still project cleanly), not as a second testable ruleset.

## Gate assessment

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `define_management_zones` (order 115.5, domain `management_zones`, `phase: '*'`), `get_management_zones` (115, read-only) |
| Reachable | pass | a newly acquired `hill_quarter_160` field has no zones and calls `define_management_zones` with a 1–6 zone plan or samples |
| Executed | source-verified only | `createFieldZones` atomic writer persists zones + gridRef + zone soils |
| Effective | pass | zones drive `fieldZonesYieldFactor`, `field.zones[].cropStand`, `zoneCropValues` and per-zone history |
| Observable & recoverable | pass | `get_management_zones`, `get_zone_detail`, `get_zone_alerts`, and `zoneBriefingAlerts` in observation |
| Settled & durable | pass | `assertFieldZones` on write; hub inline zone validation on save/tick; `zoneHistories` bounded to 4 seasons |
| Repeatable & economical | pass (source) | zone yields persist across seasons and feed rotation |

## Evidence matrix

| Step | Public tool/action | Registration | Handler / engine | Persisted state / invariants | Observation | NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Zone write | `define_management_zones` | order 115.5, `phase: '*'` | `createFieldZones` | `field.zones`, `gridRef`, zone soils, `zoneHistories` via `withFieldZoneHistories`; `assertFieldZones` enforces 1–6, acres ≤ field+tolerance 0.01, yield 0–200 | `get_management_zones` rows | per-zone stands feed `zoneCropValues` | `field-zones.ts#createFieldZones`, `#assertFieldZones`, `#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan` | source-verified |
| Constants | — | — | `FIELD_ZONES_MIN=1`, `FIELD_ZONES_MAX=6`, `ZONE_YIELD_POTENTIAL_MIN=0`, `MAX=200`, `ZONE_ACRES_TOLERANCE=0.01` | inline duplicate check in `invariants-advanced-systems.ts:398-470` | — | — | `field-zones.ts:31-41` | source-verified |
| Roll-up | — | — | `rollupZoneScalars`, `fieldZonesYieldFactor` | zone scalar fields on `field` | `get_management_zones`/`get_zone_detail` | zone yield factor applied to yield | `field-zones.ts#rollupZoneScalars`, `#fieldZonesYieldFactor` | source-verified |
| Per-zone valuation | — | — | `realism/zone-nav.ts#zoneCropValues` | zone stands | — | `scoring.ts:1586` picks zone values, else field stand | `realism/zone-nav.ts#zoneCropValues`, `scoring.ts:1586` | source-verified |
| Zone alerts | `get_zone_alerts` / observation | obs `'*'` | `realism/zone-observation.ts#zoneBriefingAlerts` | reads `zone-observability.buildZoneAlerts` | `observability.ts:7597` merges zone alerts into observation | — | `realism/zone-observation.ts#zoneBriefingAlerts`, `observe-views.ts:7597` | source-verified |
| Acquired parcel zones | — | — | `buy_land`/`create_lease` do **not** attach zones; `define_management_zones` is required | new fields start zone-less; `get_management_zones` reports none | — | zone NAV falls back to field stand | `leases.ts:1170-1195`, `field-zones.ts#createFieldZones` | source-verified |

## Notes

- `assertFieldZones` is called at the write seam (`createFieldZones`, scenario builders) but **not** by `assertStateInvariants`; the hub has an equivalent inline validator in `invariants-advanced-systems.ts#assertRealismContracts`. This is a Low documentation/duplication drift (F6), not a missing check.
- `zoneBriefingAlerts` is always merged into observation for zones present; there is no `standard` ruleset gate anymore. Empty/no-zone state produces an empty slice and bit-identical standard state because absent keys are omitted.

## Stage verdict

**Fully functional (source-verified)** — zones are writable, bounded, observable and reach yield/NAV; acquired parcels simply start unzoned and require `define_management_zones`. Low drift on `assertFieldZones` hub wiring (F6).

