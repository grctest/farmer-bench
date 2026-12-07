# Stage group 4–7: soil/quality, condition/trafficability, history, zones

Entity `irrigated_120`. seed 42, `standard`, 365 days. Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | `createSoil` builds soil from texture | `src/farmbench/engine/soil.ts` (exported), used at `leases.ts:943` | source-verified |
| Effective | Soil N/P/K + compaction/deep/stone feed a soil-quality NAV bucket, clamped 0.5..1.1, at 8,000¢/acre | `src/farmbench/engine/scoring.ts:252`, `:374-421` | source-verified |
| Effective | A+ parcel gets `soilTextureForClass('A+')` at purchase | `src/farmbench/tools/registry/leases.ts:943` | source-verified |
| Exposed | `isTrafficable`/trafficability reason | `src/farmbench/engine/soil.ts` (exported) | source-verified |
| Executed | `updateSoilWithFlux` advances soil water | `src/farmbench/engine/soil.ts` (exported) | source-verified |
| Exposed | `get_field_status` publishes soil water/temp/texture/NPK/pH | `src/farmbench/tools/registry/observability.ts:551-562` | source-verified |
| Exposed | `withFieldHistory`, `rotationAcceptance`, `rotationDiversityIndex` | `src/farmbench/engine/field-history.ts:23,138,202` | source-verified |
| Effective | Rotation penalty floor 0.7, 0.12 interval + 0.04/yr cap 0.15 | `src/farmbench/engine/field-history.ts:138` (see `land-water.md:57`) | source-verified |
| Exposed | Zone bounds MIN 1/MAX 6, potential 0..200, acre tolerance 0.01 | `src/farmbench/engine/field-zones.ts:31-40` | source-verified |
| Executed | Zone commit tool calls `createFieldZones` | `src/farmbench/tools/registry/advanced-systems.ts:2221` | source-verified |
| Executed | `fieldZonesYieldFactor` acres-weighted | `src/farmbench/engine/field-zones.ts:174-189` | source-verified |
| Executed | Zone NAV delegated from scoring | `src/farmbench/engine/realism/zone-nav.ts:26-75`; `scoring.ts` cropAssetValues | source-verified |
| Observable | Zone briefing alerts | `src/farmbench/engine/realism/zone-observation.ts:37-55` | source-verified |
| Dark | No live caller for `zoneStandPlanterParity` | `src/farmbench/engine/crop-zones.ts:575`; no references outside its file | source-verified |

## Trace

- Soil: `createSoil(texture)` at acquisition; `updateSoilWithFlux` on the
  agronomy tick; NAV via `environmentalQualityBreakdown` soil bucket
  (`scoring.ts:374`). Fertility mass balance `nutrientMassBalance`, lime via
  `apply_lime` (`soil-amendments.ts`).
- Condition: `isTrafficable`/`soilTrafficabilityReason` gate work; published by
  `get_field_status`.
- History: `withFieldHistory` bounded to last 4 seasons; `rotationAcceptance`
  returns a penalty factor (never refuses). Persisted on `FieldState`.
- Zones: `assertFieldZones` validates count, ids, acre sum; `createFieldZones`
  writes `zones` + `zoneSoils` + `zoneHistories`; `zoneCropValues` values zone
  stands for NAV; `zoneBriefingAlerts` surfaces them under `realism_v1`.

## Stage verdicts

- **4 Soil/quality: functional.** The 8,000¢/acre adjustment and clamp are live
  and read by NAV; the constant is module-private (IRR-F03).
- **5 Condition/trafficability: functional (source).**
- **6 History/rotation: functional (source).** Penalty is advisory-to-yield, by
  design, not a hard refusal.
- **7 Zones: functional in `realism_v1`, bit-identical in `standard`.** One
  exported helper, `zoneStandPlanterParity` (`crop-zones.ts:575`), has no live
  caller (Low, shared with the field-zones audit ZONE-F01); zones are absent in
  `standard` by design (`zoneCropValues` returns null), so the "absent keys
  bit-identical" contract holds at the reader boundary.
