# Stage 2 - Zone commit and rollback

**Stage question:** Does a zone commit persist a bounded zone array with `zoneSoils` and `zoneHistories`, reject invalid counts, yield potentials or acre mismatches with a specific non-destructive code, and leave the field unchanged on failure?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| One tool commits zones, from exactly one of `plan` or `samples` | `src/farmbench/tools/registry/advanced-systems.ts#parseZoneDefinitions` (2257-2295), `#defineManagementZonesTool` (2474-2579) | source-verified | confirmed |
| Zone count and `maxZones` are bounded 1..6 | `#parseZoneDefinitions` (2271-2295) | source-verified | confirmed |
| Crop ids are catalog-known; missing catalog is refused | `#parseZoneDefinitions` (2296-2320) | source-verified | confirmed |
| A refusal returns the unchanged state with `enablingTool` | `#zoneDefinitionRefusal` (2466-2472) | source-verified | confirmed |
| Engine validation failures are caught and returned as `VALIDATION_ERROR` with the state unchanged | `#defineManagementZonesTool` invoke (2557-2566) | source-verified | confirmed |
| The atomic writer commits `zones`, `zoneSoils`, `zoneHistories` in one returned state | `src/farmbench/engine/field-zones.ts#createFieldZones` (465-527) | source-verified | confirmed |
| Zone soils start as copies of the field mean; histories are seeded from existing zone history | `#createFieldZones` (504-518) | source-verified | confirmed |
| The reader cross-check runs before the state is returned | `#createFieldZones` (495-503) | source-verified | confirmed |
| Unknown field is refused before any mutation | `#defineManagementZonesTool` (2545-2552); `#createFieldZones` (474-477) | source-verified | confirmed |

## Trace

`define_management_zones{fieldId, plan|samples, maxZones?}` → `parseZoneDefinitions` → `createFieldZones` → builder → `assertFieldZones` → `describeFieldZones` cross-check → single new `FarmState` with all three zone maps. Any throw is caught and the original state is returned with `VALIDATION_ERROR`.

## Gaps

- None source-verified.
