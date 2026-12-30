# 2 — Zone setup

## Scope

`createFieldZones` or `buildFieldZonesFromPlan`/`buildFieldZonesFromSamples`; verify `FIELD_ZONES_MIN`/`FIELD_ZONES_MAX`, `ZONE_ACRES_TOLERANCE`, unique ids, and `zoneAcresTotal` against the parent field.

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded, not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical 365-day opening; `F-001` starts with two zones from `buildOpeningStripZonesForField` |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks |
| Evidence | `source-verified` only |

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Define zones | `define_management_zones` (`fieldId`, `plan[]` or `samples[]`, `maxZones`; plan items `{id, acres, soilClass, slopePct, drainageClass, yieldPotentialPct, cropId}`) | order 115.5, domain `management_zones`, phase `*`; no prerequisite | `defineManagementZonesTool` → `parseZoneDefinitions` → `createFieldZones` | atomically writes `zones`, `zoneSoils`, `zoneHistories`; zone soils start as field-mean copies | none (synchronous tool mutation) | `assertFieldZones` + per-tick `assertRealismContracts`; `describeFieldZones` reader agreement | result returns zoneCount/headlandAcres/zones | zone setup has no cash post | `src/farmbench/tools/registry/advanced-systems.ts` (entry ~2767), `src/farmbench/engine/field-zones.ts#createFieldZones` (463) | source-verified |
| Zone count bounds | schema `minItems: 1`, `maxItems: 6`; handler checks `FIELD_ZONES_MIN..FIELD_ZONES_MAX` | as above | `parseZoneDefinitions`, `createFieldZones` | rejects before mutation | — | `assertFieldZones` throws TypeError | `VALIDATION_ERROR` | — | `field-zones.ts#FIELD_ZONES_MIN` (27), `#FIELD_ZONES_MAX` (30), `#assertFieldZones` (73) | source-verified |
| Acre sum / tolerance | `zoneAcresTotal`; plan acres summed to integer thousandths against `field.acres + 0.01` | — | `parseZoneDefinitions` (`INVALID_ACRES`), then `assertFieldZones` | rejects over-tolerance zone plans | — | invariants repeat the `field.acres + 0.01` check | `zoneAcresTotal` published in `describeFieldZones` | — | `field-zones.ts#zoneAcresTotal` (47), `#ZONE_ACRES_TOLERANCE` (36) | source-verified |
| Unique ids | plan ids must equal `Z-01..Z-06` in order; `assertFieldZones` rejects duplicate ids | — | `parseZoneDefinitions`, `assertFieldZones` | rejects duplicates | — | `assertRealismContracts` duplicates check | `VALIDATION_ERROR` | — | `advanced-systems.ts#parseZoneDefinitions`; `field-zones.ts#assertFieldZones` | source-verified |
| Samples → zones | `samples[]` `{phosphorusKgHa, potassiumKgHa, ph, organicMatterPct?, id?, xM?, yM?}` | as above | `buildFieldZonesFromSamples` | equal-acre quantile split; last zone takes remainder so total == field acres | — | `assertFieldZones`; yield potential clamped 0..200 | — | — | `field-zones.ts#buildFieldZonesFromSamples`, `#buildFieldZonesFromPlan` | source-verified |
| Yield factor | — | — | `fieldZonesYieldFactor` | acres-weighted yieldPotentialPct/100, 1-zone at 100 == 1 | — | read-only | — | used only by whole-field/field-level readers, not per-zone planting (zone plant applies its own `zoneFactor`) | `field-zones.ts#fieldZonesYieldFactor` (157) | source-verified |
| Re-definition guard | `define_management_zones` may be called on any field at any phase | — | `createFieldZones` | **no active-stand / existing-lot guard**: replaces `zones`, `zoneSoils`, `zoneHistories` | — | no invariant validates `inventory.zoneId` against current zone ids | prior stands/cut counters vanish; prior lot zone ids orphaned | — | `field-zones.ts#createFieldZones` (463–519) | source-verified |

## Result

**Partially functional.** The primary constraints (`FIELD_ZONES_MIN`/`MAX`, `ZONE_ACRES_TOLERANCE`, unique `Z-0N` ids, `zoneAcresTotal` against parent acres, atomic writer, per-tick validation) are enforced in the exact symbols named by the prompt. `define_management_zones` is provider-visible with a closed schema and reaches the atomic writer.

Defects: (1) a second `define_management_zones` call can overwrite an occupied field (FZ-09); (2) the schema advertises `cropId` on plan items but `parseZoneDefinitions` drops it and `ZonePlanSpec`/`buildFieldZonesFromPlan` do not carry it (FZ-11); (3) `zoneAcresTotal` is not published by the `define_management_zones` response (only count, headland and zones) — minor observation friction. No runtime probe was performed.
