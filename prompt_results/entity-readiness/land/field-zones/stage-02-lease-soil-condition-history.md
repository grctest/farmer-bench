# Stage 3–6: lease terms, soil/quality, condition, crop history

Entity: one field's zones. seed 42, `realism_v1`, cell 5 m, 365 days.
Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Exposed | Lease notice day 185, installments [1,215] | `src/farmbench/engine/lease-engine.ts:38-41` | source-verified |
| Executed | Renewal / renegotiation expiry | `lease-engine.ts:1053,1392,1593,1644` | source-verified |
| Effective | Soil-quality NAV bucket 8,000¢/acre clamp 0.5..1.1 | `src/farmbench/engine/scoring.ts:252,374-421` | source-verified |
| Executed | `rollupSoilWeighted`: acres-weighted soil, largest zone texture, 1-zone exact | `src/farmbench/engine/field-zones.ts:196-240` | source-verified |
| Executed | `rollupZoneScalars`: acres-weighted pest/disease/weed/progress | `field-zones.ts:253-271+` | source-verified |
| Executed | `isTrafficable` / `updateSoilWithFlux` live | `src/farmbench/engine/soil.ts` (exported) | source-verified |
| Effective | Zoned rotation penalty reaches planting | `src/farmbench/engine/agronomy.ts:2035` (`zonedRotationPenaltyFactor`) | source-verified |
| Effective | Zone history merged into field history, latest per year wins | `src/farmbench/engine/field-history.ts:339-359` (live); `field-zones.ts:432-455` is test-only | source-verified (corrected) |
| Dark | `rotationPenaltyForZonedStore` and `withPlantingHistoryQuality`/`plantingRotationQuality` have no production caller | `field-history.ts:497,644,669`; no external refs | source-verified |

## Trace

- Soil per zone: `zoneSoils[zoneId]`, rolled up by `rollupSoilWeighted` for field
  reads; per-zone soil diverges after zone-specific operations
  (`crop-zone-commit.ts`).
- History: `appendZonedHistory` keeps 4 seasons per `fieldId:zoneId`
  (`field-history.ts:247`); `zonedRotationPenaltyFactor` acres-weights
  `rotationPenaltyForFieldZone` into the planting decision at
  `agronomy.ts:2035`.
- Field roll-up: `mergeFieldZoneHistoriesToField` (`field-history.ts:339`)
  collapses zones to one record per crop-year. `mergeZonedHistoryToField`
  (`field-zones.ts:432`) performs the same collapse but is only reached from
  tests.

## Stage verdicts

- **3 Lease: functional (source)**; not zone-specific.
- **4 Soil/quality: functional (source).**
- **5 Condition: functional (source).**
- **6 History/rotation: partially functional.** The live zoned penalty path is
  wired, but the per-zone→field merge is lossy (ZONE-F03) and two exported
  history helpers are unwired (ZONE-F02).
