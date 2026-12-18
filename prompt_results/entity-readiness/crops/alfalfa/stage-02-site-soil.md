# Stage 2 — Site and soil: best and worst ground

Verdict: **fully functional**. Evidence: source-verified.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_soil_report`, `get_field_status`, `get_observation`, `manage_soil`/lime/field-work tools in registry. |
| Reachable | pass | soil truth seeded from texture in `createSoil`; no hidden prerequisite to read. |
| Executed | pass | `createAgronomySystem` reads soil each tick; `applyFieldOperationCompletion` settles lime/till. |
| Effective | pass | pH, texture class, compaction and stone feed the stand's daily quality and yield potential; trafficability gates work. |
| Observable | pass | `soilGradingQualityFactor`/staleness and `soilTrafficabilityReason` published in field status. |
| Settled/durable | pass | soil fields validated by `assertStateInvariants` and persisted across ticks. |
| Repeatable | pass | rotation interval 3 and +2 % legume credit consumed in every crop-year. |

## Evidence matrix

| Claim | Source symbol / location | Class |
|---|---|---|
| Texture → field capacity / wilting point / infiltration | `src/farmbench/engine/soil.ts#fieldCapacityMmForTexture`, `#wiltingPointMmForTexture`, `#infiltrationCapacityMm` | source-verified |
| Soil-class yield multiplier at planting | `src/farmbench/engine/soil.ts#soilClassYieldMultiplier` used in `crop-completion.ts#applyPlantCompletion` (1055) and `crop-zones.ts#plantZone` (518-529) | source-verified |
| pH quality factor reaches crop decision | `soil.ts#phQualityFactor` consumed in `agronomy.ts:2019` (managementQuality channel) | source-verified |
| Lime correction / staleness clock | `src/farmbench/engine/soil.ts#applyLime`, `soil-grading.ts#limeStaleStatus`, `#LIME_STALE_DAYS_WITHIN_HORIZON`, `#soilGradingQualityFactor`, `#limeStalenessYieldFactor` | source-verified |
| Trafficability gate + reason | `soil.ts#isTrafficable`, `#soilTrafficabilityReason`; consumed `agronomy.ts:1459`, published `observability.ts:639/2510` | source-verified |
| Compaction / stone penalty | `crop-completion.ts#compactionAfterPass`, `observe-alerts.ts`/`agronomy.ts` stone penalty channel | source-verified |
| Rotation interval 3 for alfalfa | `src/farmbench/engine/crop-quality.ts#ROTATION_INTERVAL_YEARS` line 1686 | source-verified |
| Preceding alfalfa +2 % quality bonus | `crop-quality.ts#refinedRotationQualityFactor` lines 667-672 (`last === 'alfalfa'` → ×1.02, canola ineligible via `rotationQualityCreditEligibleSuccessor`); consumed `agronomy.ts:2038-2041` | source-verified |
| Pathogen pressure live across stand | `crop-quality.ts#rotationPathogenPressure` called at line 675 of `refinedRotationQualityFactor`, `perennial-blocks.ts:826`, and published `observability.ts:689-691` | source-verified |
| Drainage / waterlogging ground | `lat.md/land-water.md#Drainage`; `tile-drainage.ts#drainedWaterloggingFactor`, `#effectiveDrainageCoefficientMmPerDay` | source-verified |

## Complete trace

- **Exposed/schema**: field-work and soil report tools; `soil` args in provider
  schema via `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`.
- **Reachable/executed**: field selected by `fieldId`, soil state is core state;
  `createAgronomySystem` walks fields every tick (`systems.ts` field-scan 10).
- **Effective**: a low-pH/waterlogged/compacted/stony field drags
  `managementQuality`/`physicalQuality`, which multiplies cumulative quality
  and hence biological yield and forage grade; `isTrafficable` pauses field work.
- **Observable/recoverable**: `get_field_status` publishes
  `trafficabilityReason`, pH/lime staleness; blocked work stays queued with an
  enabling tool rather than paying and forgetting.
- **Settlement/NAV**: soil N/P/K and pH are structural NAV inputs in
  `scoring.ts#environmentalQualityBreakdown`; no money moves in discovery.
- **Repeatability**: rotation memory bounded to four seasons
  (`field-history.ts#rotationAcceptance`); the +2 % credit is recomputed each
  crop-year from persisted history.
- **Findings**: none specific. Note: best/worst ground depends on crops.md/land-water.md
  soil physics; alfalfa has no separate pH threshold beyond the shared
  `phQualityFactor`, which is consistent with a perennial stand that dislikes
  acidity (the factor is applied every day, not only at planting).
