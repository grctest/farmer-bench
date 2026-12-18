# Stage 7 — Spatial zones and per-zone truth (`home_place_40`)

Verdict: **Fully functional**. Zones are committed to state by one atomic writer, bounded, observable, and valued into NAV without double counting. Evidence: **source-verified**. Runtime **not re-probed** (seed 1, standard opening, 365 days).

## Opening configuration

`buildStartingState` → `buildOpeningStripZonesForField` (2 strips of 20 acres, yield potentials `100 ± spread`) → `attachRealismZonesToField` (`assertFieldZones` first) → `FieldState.zones`, `gridRef` (1 m cells), `zoneSoils` (P/K offset per zone around the field mean). `zoneHistories` starts absent.

## Evidence matrix

| Gate | Tool/schema | Registration/availability | Handler | Engine mutation | Night/scheduler | Persisted state/invariants | Observation | Ledger/NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `define_management_zones` (advanced systems, order 115.5), readers `get_management_zones`, `get_zone_detail`, `get_zone_alerts`, and `get_field_status.include_zones` | registered in the advanced-systems and observe groups | `createFieldZones` through `src/farmbench/engine/facade.ts#applyFieldZones` and the `define_management_zones` handler | single atomic writer of `zones`, `zoneSoils`, `zoneHistories` | none | `FIELD_ZONES_MIN = 1`, `FIELD_ZONES_MAX = 6`; `ZONE_YIELD_POTENTIAL_MIN = 0`, `MAX = 200`; acres within `ZONE_ACRES_TOLERANCE = 0.01` of the field | `describeFieldZones` publishes per-zone acres, share, yield factor, scalar rollup | zone yield potential is embedded in each zone stand at planting | `src/farmbench/engine/field-zones.ts#assertFieldZones`, `#createFieldZones` | source-verified |
| Executed | builders | called only from `createFieldZones` | `buildFieldZonesFromSamples`, `buildFieldZonesFromPlan` | exactly one of samples/plan required; rejects a half-updated field | none | `assertFieldZones` after build; reader must agree on zone count | zone rows | none | `field-zones.ts#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan` | source-verified |
| Effective | rollup | read-only | `fieldZonesYieldFactor`, `rollupZoneScalars` | none | none | derived from zone list | returned in `get_management_zones` | no second yield multiplier | `field-zones.ts#fieldZonesYieldFactor`, `#rollupZoneScalars` | source-verified |
| Settled | NAV | `computeNav`→`cropAssetValues` | `zoneCropValues` first; `null` falls back to the field stand | per-zone stand value × grid quality factor; zone acres only | grid tick advances `gridQuality` | no double count with the field stand | `get_nav_breakdown` zone lines via `zoneGrowingLines` | growing/perennial buckets | `src/farmbench/engine/realism/zone-nav.ts#zoneCropValues` | source-verified |
| Observable | zone alerts | `buildObservation` | `zoneBriefingAlerts` | none | none | reads persisted zones/pens | `[TYPE] message Cause: chain`, severity map, enabling tool, cause chain | none | `src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` | source-verified |
| Repeatable | history merge | zone completion | `withFieldZoneHistories` | zone series keyed `fieldId:zoneId`, four seasons, merged into field history | `crop-zone-commit.ts` | `invariants-extra.ts` validates zone history series | field history readout | rotation penalty | `src/farmbench/engine/field-history.ts#withFieldZoneHistories` | source-verified |

## Notes on "bit-identical under standard"

The repo now has a single realism mode; every opening carries zones. The additive contract still holds: `zoneCropValues` returns `null` when a field has no zone stands (scoring falls back to the field stand), `zoneBriefingAlerts` is empty without zone/pen state, and the realism modules are pure reads, so a legacy state without the zone keys prices identically with the modules present or absent.

One observation-level gap (not counted as a finding): per-zone soil (`zoneSoils`) can diverge from the field mean after zone-scoped lime or nutrient work, but `environmentalQualityBreakdown` prices only `field.soil`. Zone soil differences are published in zone rows but never reach the soil-quality NAV bucket.
