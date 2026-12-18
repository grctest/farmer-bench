# Stage 7 — Spatial zones and per-zone truth (`dads_place_240`)

**Claim audited**: `assertFieldZones`, `FIELD_ZONES_MIN = 1`/`MAX = 6`, zone yield bounds 0–200, `ZONE_ACRES_TOLERANCE = 0.01`, builders, `rollupZoneScalars`, `fieldZonesYieldFactor`, `zoneHistories` and `zoneCropValues` are committed and observable under `realism_v1`; absent zone keys stay bit-identical under `standard`.

**Stage verdict**: **Fully functional** for the supported rulesets (standard: inert by design; realism_v1: live).

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Bounds | `field-zones.ts#FIELD_ZONES_MIN = 1`, `#FIELD_ZONES_MAX = 6`, `#ZONE_YIELD_POTENTIAL_MIN = 0`, `#ZONE_YIELD_POTENTIAL_MAX = 200`, `#ZONE_ACRES_TOLERANCE = 0.01`, `#assertFieldZones` | source-verified | Pass |
| Builders / commit | `#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan`, `#createFieldZones` (called by `facade.ts#endPhase` and `advanced-systems.ts` tool) | source-verified | Pass |
| Yield / rollup | `#fieldZonesYieldFactor`, `#rollupZoneScalars` | source-verified | Pass |
| Zone history | `#withFieldZoneHistories` called from `createFieldZones` (line 502); `crop-zone-commit.ts#applyZoneCompletion` also writes zone histories | source-verified | Pass |
| Zoned NAV | `realism/zone-nav.ts#zoneCropValues` called by `scoring.ts#computeDetailedNav` (line 1469); returns null → field stand fallback, no double count | source-verified | Pass |
| Zone alerts | `realism/zone-observation.ts#zoneBriefingAlerts` called in `observe-views.ts` (line 5034) | source-verified | Pass |
| Standard bit-identity | `zone-observation.ts` header: a state without zones/grid gets empty slices; `zoneCropValues` null falls back; `invariants-advanced-systems.ts` forbids standard from enabling zones/grid | source-verified | Pass |

## Full trace

- **Public tools / actions**: `commit_field_zones` (advanced-systems/facade), zoned plant/harvest/terminate work orders, `get_field_status(includeZones)`, `set_variable_irrigation`.
- **Registration / availability**: zoned tools registered once; under the persona's `standard` ruleset `runConfig` forbids zones/grid, so these tools are gated off — by design, not a defect.
- **Handler → engine**: `createFieldZones` builds from samples or plan, asserts bounds, seeds zone history from `withFieldZoneHistories`, and commits per-zone yield factor/population.
- **Scheduler / Night**: `scheduler/zone-commit.ts#applyZoneCompletion` commits zone progress; `spatial/grid-tick.ts` advances grid truth for zoned+grid fields.
- **Persisted state / invariants**: zone state lives in `FieldState.zones` (realism seam); `assertAdvancedSystemsState` bounds 1..6 zones, yield 0..200, population 0.2..1.5, row spacing 0.15..1.0; absent seams pass trivially in standard.
- **Observation / alerts**: `get_field_status` includes zones when `includeZones` and no pending precision prescriptions; `zoneBriefingAlerts` flattens cause chains into the observation alert list under realism.
- **Ledger / NAV**: `zoneCropValues` contributes zone stand values to `computeDetailedNav`; null fallback keeps standard NAV unchanged.
- **Evidence class**: source-verified.

## Notes

- A purchased/leased `dads_place_240` field is created without zones; an agent in realism mode must explicitly commit a zone plan through `commit_field_zones`. This is an opt-in seam, not a missing loop.
- Zone history is bounded to four seasons by `zoneHistoryKey`, matching field history.
