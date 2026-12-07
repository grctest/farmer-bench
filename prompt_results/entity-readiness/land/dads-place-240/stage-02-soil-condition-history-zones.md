# Stage group 4–7: soil/quality, condition, history, zones

Entity `dads_place_240`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Effective | Soil-quality NAV bucket 8,000¢/acre, clamp 0.5..1.1 | `src/farmbench/engine/scoring.ts:252,374-421` | source-verified |
| Effective | B+ texture assigned at buy | `tools/registry/leases.ts:943` | source-verified |
| Executed | `updateSoilWithFlux`, `isTrafficable` live | `engine/soil.ts` (exported) | source-verified |
| Exposed | Soil fields in `get_field_status` | `tools/registry/observability.ts:551-562` | source-verified |
| Exposed | History/rotation helpers | `engine/field-history.ts:23,138,202` | source-verified |
| Executed | Zone commit/bounds/NAV | `engine/field-zones.ts:31-40,72,465`; `tools/registry/advanced-systems.ts:2221`; `engine/realism/zone-nav.ts:26-75` | source-verified |
| Dark | `zoneStandPlanterParity` unwired | `engine/crop-zones.ts:575` | source-verified |

## Stage verdicts

- **4 Soil/quality: functional.** (DAD-F03 private constant.)
- **5 Condition/trafficability: functional (source).**
- **6 History/rotation: functional (source).**
- **7 Zones: functional under `realism_v1`, bit-identical in `standard`.** One
  unwired helper (shared ZONE-F01).
