# Stage 1 — Identity and profile

**Verdict: Fully functional** (one Low documentation caveat).
Evidence class: **source-verified** (static; no runtime probe).

## Evidence matrix

| Gate | Status | Evidence (file#symbol:lines) | Class |
|---|---|---|---|
| Exposed — exactly one entity entry | Pass | `engine/pests.ts#PEST_PROFILES` (339–507): single key `soybean_aphid` (354) | source-verified |
| Exposed — correct phase/domain / provider-visible | Pass | Profile is engine data; surfaced via `tools/registry/field-work.ts#scout_field` (696–...) and `field-work-advisory.ts#pestProfileForCrop` (97–113); neither is a placeholder | source-verified |
| Exposed — schema admits actions/aliases | Pass | `scout_field` accepts `fieldId`/`field_id`, `zoneId`/`zone_id` (`field-work.ts:707,716`); profile id is engine-owned, not caller-supplied | source-verified |
| Reachable — host crop and stage gate | Pass | `cropIds: ['soybean']`, `susceptibleStages: ['vegetative','flowering']` (`pests.ts:358,366`); `profileForCropState` (517–564) enforces both | source-verified |
| Executed — profile selection has live callers | Pass | `agronomy.ts:1066,1666`; `crop-completion-harvest.ts:1198,1348`; `field-work-advisory.ts:109`; `field-work-resistance.ts:84,155` | source-verified |
| Effective — state-derived numbers | Pass | `8/30 °C`, `420` DD, `2,200¢/ac`, `0.8`, `0.2` at `pests.ts:359–365`; `pestTreatmentChargeCents` (295–303) charges profile cost | source-verified |
| Observable / recoverable | Pass | `field-work-advisory.ts#pestEpidemiologyAdvice:257–287` publishes `profileId`, `profileName`, `kind`, `degreeDayThreshold`, `actionThreshold`, `economicThreshold` | source-verified |
| Settled / durable | Pass | Nightly stamp `field.cropQuality.settledPestProfileId = settledProfile.id` (`agronomy.ts:2078`); no profile duplication on tick (`tick.ts#runTick:83–120`) | source-verified |
| Repeatable / economical | Pass | Profile is static catalog-like data; no seed-dependent identity mutation | source-verified |

## Complete trace

- **Public tool/action and schema:** `scout_field` (`field_work`, phase `*`, order 17.5);
  `get_crop_guide` / `get_field_status` read the crop and stage vocabulary.
  No public tool lets a caller set a pest profile id or its economics.
- **Registration and availability:** `TOOL_REGISTRY` assembles `fieldWorkToolEntries`
  once; `TOOL_BY_NAME` throws on duplicate names (`lat.md/tools.md:15`); the
  profile lives in one map, not a shadow registration.
- **Handler:** `field-work.ts#scout_field` derives `scopedComponents` via
  `agronomy.ts#pestPressureComponents` (748–754) and calls
  `pestProfileForCrop(stand.cropId, scopedComponents, {stage})` (763–765).
- **Engine mutation:** none at this stage (identity only); the nightly agronomy
  pass stamps `settledPestProfileId` (2066–2080).
- **Scheduler/Night caller:** `agronomy.ts#createAgronomySystem` night tick
  (1620–1755, 2066–2080) re-selects and stamps the profile each night.
- **Persisted state and invariants:** `field.cropQuality.settledPestProfileId`
  (`crop-completion.ts:116`); `tick.ts#runTick` (109,117) runs summary and full
  invariants; `state/invariants.ts#assertFieldChemicalState` (701–719) bounds
  resistance but has no aphid-specific field (no corruption path found).
- **Observation/alert:** `observe-alerts.ts#fieldDecisionProjection` (3971–4005)
  publishes `pestPressure.profileId/profileName/kind` with `advisory-projection`
  basis and `settlementInput:false`.
- **Ledger/NAV settlement:** none at this stage; the profile's cost reaches the
  ledger only via a completed spray work order (`agronomy.ts#weedCompletionCharges:776–842`).
- **Exact source symbols:** `pests.ts#PEST_PROFILES:339`, `#PEST_PROFILES.soybean_aphid:354`,
  `#profileForCropState:517`; `field-work-advisory.ts#pestProfileForCrop:97`;
  `catalog/data/crops/soybean.json:59–67`.

## Caveat (SA-05, Low)

The profile magnitudes (420 DD, 2,200¢, 0.8, 0.2) are plan/estimate values — the
soybean catalog marks yield and economics as `estimate`/`low` (`soybean.json:95–106`)
and `PestProfile` documents thresholds as "provisional extension-service magnitudes
pending calibration" (`pests.ts:308–311`). The scouting readout does not currently
tag them provisional for a non-provisional profile; tag the magnitudes as estimates
rather than implying calibration. See [findings-and-fixes.md](findings-and-fixes.md).
