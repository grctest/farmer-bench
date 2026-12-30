# 1 — Orientation

## Scope

`get_management_zones`, `get_zone_detail`, `get_zone_alerts`, and `get_field_status`: can the agent enumerate zone ids, acres, soil/quality state, current stands, and the next enabling tool before any zone is planted?

## Audit header

| Field | Value |
|---|---|
| Seed | `--seed 1` (recorded, not re-probed) |
| Ruleset | `realism_v1` |
| Opening scenario | canonical 365-day opening (`buildStartingState`): 40 ac `F-001`, two 20-ac zones `Z-01`/`Z-02`, cash, `H-001`, fleet, structures |
| Active domains | `farm`, `livestock`, `machinery`, `storage` |
| Horizon | 365 days / 1,460 ticks |
| Evidence | `source-verified` only; no `runtime-probed` claim |

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler | Engine / source | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Enumerate zones | `get_management_zones` (`fieldId`/`field_id`, `cursor`/`offset`, `limit`; 25/page) | `TOOL_REGISTRY` order 115, domain `management_zones`, phase `*`, readOnly, no prerequisite | `managementZonesTool` | `describeManagementZoneSeam` unions `field.zones` and `field.managementZones`; emits zoneId/acres/sharePct/yieldPotentialPct/soilClass/cropId/source/prescriptions | read-only; zone ids seeded on opening `F-001` by `buildOpeningStripZonesForField` | `get_management_zones` itself; `zoneCount` in result | none | `src/farmbench/tools/registry/advanced-systems.ts` (entry ~2875), `src/farmbench/engine/crop-zones.ts#describeManagementZoneSeam` | source-verified |
| Zone detail | `get_zone_detail` (`zoneId`/`zone_id`, `fieldId`/`field_id`, `cursor`/`limit`) | order 1.6, domain `observe`, phase `*` | `getZoneDetail` | reads `zones` else `managementZones`; returns cropId, stage, yieldPotentialPct, pestLevel, diseaseLevel, lastScouted, progress, prescriptions, grid/cells | read-only; pending precision soil test can hide prescriptions (`SOIL_TEST_PENDING`) | response itself | none | `src/farmbench/tools/registry/observability.ts#getZoneDetail` | source-verified |
| Zone alerts | `get_zone_alerts` (`type`, `cursor`/`limit`) | order 4.5, domain `observe`, phase `*` | `getZoneAlerts` | `buildZoneAlerts(state)` | read-only | `FLOWER_CUT_STATUS` carries `cutCount`, `flowerGrade`, `vaseLifeDaysRemaining` when flower lots remain in inventory | none | `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (lines ~745–775) | source-verified |
| Field status | `get_field_status` (`fieldId`/`fieldIds`, `include_zones` default on) | order 1.5, domain `observe`, phase `*` | `getFieldStatus` | `describeManagementZoneSeam`; zone rows carry zoneId/acres/cropId/stage/yieldPotentialPct | read-only | `field.cropStand.flowerCutting` exposed only for the *whole-field* stand; zone rows carry no cut counter | none | `src/farmbench/tools/registry/observability.ts#getFieldStatus` | source-verified |
| Next enabling tool | `get_zone_alerts` guidance; `define_management_zones` / `build_structure` discovery | `define_management_zones` order 115.5 domain `management_zones`; `build_structure` order 46.7 domain `operations`, phase M/A/E | `defineManagementZonesTool`; `build_structure` | — | — | zone alerts carry `enablingTool`; zone reads do not publish a next-step hint | — | `src/farmbench/tools/registry/advanced-systems.ts` (115.5), `src/farmbench/tools/registry/structures.ts` (46.7) | source-verified |
| Registry / schema plumbing | `exportToolSchemas`; `providerVisibleTools`; `availableToolsForState`; `validateToolArgs`; `normalizeToolArgKeys` | admitted unless `placeholder`/`agentSafe:false`; phase filter; prerequisite domain filter; `zone_id` → `zoneId` alias | — | — | — | — | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (882), `#providerVisibleTools` (1006), `#availableToolsForState` (1092); `runner/tool-validation.ts#validateToolArgs` (252); `tools/registry-types.ts#normalizeToolArgKeys` (354) | source-verified |

## Result

**Partially functional.** Before planting, the agent can enumerate `Z-01`/`Z-02`, acres, share, yield potential, soil class, crop id and prescriptions via `get_management_zones`, and can read a zone's stage, pest/disease pressure, scouting date and progress via `get_zone_detail`. `get_zone_alerts` names `FLOWER_CUT_STATUS` fields and guidance after cuts exist.

Gaps: (1) the zone reads do not expose per-zone `cutsThisYear`/`expectedCutsPerYear`, flower grade, or per-zone soil water/chemistry, even though the whole-field observation row does expose `flowerCutting` — see FZ-08; (2) `get_field_status` zone rows carry only five scalar fields; (3) neither zone read publishes an `enablingTool` hint for the next step before planting. No runtime probe was performed.
