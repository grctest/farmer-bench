# Stage 7 — Spatial zones and per-zone truth

**Verdict: Functional (source-derived; runtime not re-probed).**
Zones can be committed for `dads_place_240` through `define_management_zones` (1..6 zones, acres within 0.01 of the field, yield potential 0..200), per-zone stands feed `zoneCropValues` in `computeNav`, per-zone histories persist and merge into field history, and `zoneBriefingAlerts` surfaces zone alerts in `buildObservation`. Standard states without zone keys stay additive/bit-identical (absent keys are omitted from canonical JSON and `zoneCropValues` returns null).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| `FIELD_ZONES_MIN = 1`, `FIELD_ZONES_MAX = 6`, `ZONE_YIELD_POTENTIAL_MIN = 0`, `ZONE_ACRES_TOLERANCE = 0.01` | `engine/field-zones.ts:31-41` | source-verified |
| `assertFieldZones` enforces count, ids, acres and yield bounds | `field-zones.ts:73-173` | source-verified |
| `buildFieldZonesFromSamples` / `buildFieldZonesFromPlan` | `field-zones.ts:315,382` | source-verified |
| `createFieldZones` commits `zones`, `zoneSoils`, `zoneHistories` atomically, with `fieldZonesYieldFactor`/`rollupZoneScalars` | `field-zones.ts:463-560` | source-verified |
| `rollupZoneScalars` / `fieldZonesYieldFactor` live | `field-zones.ts:254,175` | source-verified |
| Per-zone yield potential applied at planting | `engine/crop-zones.ts:526` | source-verified |
| `zoneCropValues` in NAV (per-zone stands, no field double count) | `realism/zone-nav.ts:17`; `scoring.ts:1586` | source-verified |
| `zoneBriefingAlerts` surfaced in observation | `realism/zone-observation.ts:53`; `observe-views.ts:7597` | source-verified |
| `zoneHistories` written at zoned harvest and mirrored on zone creation | `crop-zone-commit.ts:323`; `field-zones.ts:502` | source-verified |
| `define_management_zones` provider-visible at order 115.5, `get_management_zones` at 115 | `tools/registry/advanced-systems.ts:2768-2900` | source-verified |
| No zone key emitted for absent state | `scoring.ts` `zoneCropValues` returns null when no zone stands | source-verified |

## Trace

| Element | Evidence |
|---|---|
| Public tools | `define_management_zones` (management_zones, `*`, 115.5), `get_management_zones` (`*`, 115), `get_field_status` (`include_zones`) |
| Handler | `advanced-systems.ts#defineManagementZonesTool`, `#managementZonesTool` |
| Engine mutation | `createFieldZones` writes `field.zones[]`, `field.zoneSoils`, `field.zoneHistories` |
| Night/scheduler caller | zoned work orders and `crop-zone-commit` on completion |
| Persisted state | `field.zones[]` (`id Z-01..Z-06`, acres, soilClass, yieldPotentialPct, cropStand), `zoneHistories`, `zoneSoils` |
| Observation | `zoneBriefingAlerts` → alerts; `get_field_status` zone rows (`zoneId`, acres, cropId, stage, yieldPotentialPct) |
| Ledger/NAV | zone stands valued via `zoneCropValues`; per-zone yield potential reaches growing-crop NAV |
| Invariants | `assertFieldZones` + `invariants-advanced-systems.ts:415,1004` bounds |

## Findings

- No open defect for `dads_place_240` in this stage. The default opening has no zones on a freshly bought field, so "absent zone keys stay bit-identical under standard" holds via `zoneCropValues` returning null and zone fields being omitted.

