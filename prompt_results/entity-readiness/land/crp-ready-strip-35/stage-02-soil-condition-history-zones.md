# Stage group 4–7: soil/quality, condition, history, zones

Entity `crp_ready_strip_35`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Effective | Soil-quality NAV bucket 8,000¢/acre, clamp 0.5..1.1 | `src/farmbench/engine/scoring.ts:252,374-421` | source-verified |
| Effective | C-class texture assigned at buy | `src/farmbench/tools/registry/leases.ts:943` | source-verified |
| Executed | `updateSoilWithFlux`, `isTrafficable` live | `src/farmbench/engine/soil.ts` (exported) | source-verified |
| Exposed | Soil water/temp/texture/NPK/pH in `get_field_status` | `src/farmbench/tools/registry/observability.ts:551-562` | source-verified |
| Exposed | `withFieldHistory`/`rotationAcceptance`/`rotationDiversityIndex` | `src/farmbench/engine/field-history.ts:23,138,202` | source-verified |
| Effective | Cover fraction/nitrate leaching are current conservation authorities | `src/farmbench/engine/soil.ts` (`coverFractionForField`, `nitrateLeachingKgHa`) | source-verified |
| Executed | Zone commit and bounds | `src/farmbench/engine/field-zones.ts:31-40,72,465`; `tools/registry/advanced-systems.ts:2221` | source-verified |
| Executed | Zone NAV delegated | `src/farmbench/engine/realism/zone-nav.ts:26-75` | source-verified |
| Dark | `zoneStandPlanterParity` no live caller | `src/farmbench/engine/crop-zones.ts:575` | source-verified |

## Trace

- Soil: `createSoil('...C...')` at buy; agronomy tick updates water/nutrients;
  soil quality priced by `environmentalQualityBreakdown` (`scoring.ts:374`).
- Conservation: CRP cover leaves planting/insurance acres per the restriction
  and blocks cash-crop work orders; `coverFractionForField`/`nitrateLeachingKgHa`
  are the cover-effect authorities (exported in `soil.ts`).
- History/zones as in the shared land trace; zone values reach NAV via
  `zoneCropValues` and observation via `zoneBriefingAlerts`.

## Stage verdicts

- **4 Soil/quality: functional.** C ground still prices through the same live
  bucket; constant is module-private (CRP-F04).
- **5 Condition/trafficability: functional (source).**
- **6 History/rotation: functional (source).**
- **7 Zones: functional under `realism_v1`, bit-identical in `standard`.** One
  unwired helper (shared ZONE-F01).
