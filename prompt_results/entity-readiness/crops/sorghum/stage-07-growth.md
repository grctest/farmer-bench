# Stage 7 — Growth and monitoring

**Outcome:** fully functional (source-verified). The 1,300-GDD stand advances under the
38 °C ceiling, the stage ladder and predicted flowering are published, and water/nitrogen
stress plus the next enabling tool are exposed.

## Evidence matrix

| Check | Evidence class | Source symbol / path | Status |
|---|---|---|---|
| `createCropStand` opens a 1,300-GDD stand at base 10 / upper 38 | source-verified | `phenology.ts#createCropStand`; `crop-completion.ts` (base/upper/gddTarget) | pass |
| `gddForDay` applies the 38 °C ceiling | source-verified | `phenology.ts#gddForDay` | pass |
| `stageForGdd` / `stageForStandGdd` live | source-verified | `phenology.ts#stageForGdd`, `#stageForStandGdd`; `advanceCropStandTick` | pass |
| Live per-day authority is `advanceCropStandTick` | source-verified | `agronomy.ts`, `crop-zones.ts`, `crop-completion.ts` | pass |
| `advanceStandDayWithClimate` test-only wrapper | source-verified | `phenology.ts` (no production caller) | noted |
| `effectiveGddForDay` and `photoperiodFactor` wired | source-verified | `phenology.ts#effectiveGddForDay`, `#photoperiodFactor` | pass |
| Vernalization irrelevant for sorghum | source-verified | `sorghum.json` `vernalization_included: false`; `stageForStandGdd` skips hold | pass |
| `dailyQualityProduct` stage-gated | source-verified | `phenology.ts#dailyQualityProduct`; `agronomy.ts` | pass |
| `get_field_status` publishes population, stage, predicted flowering, stress, next tool | source-verified | `tools/registry/observability.ts` lines ~940–1010 | pass |
| Stage ladder | source-verified | `STAGE_GDD_FRACTIONS`: planted/emergence/vegetative/flowering/grain_fill/mature (no separate `boot` stage) | noted |
| `waterStressKyDiagnostics` reaches observation | source-verified | `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `observability.ts` | pass |

## End-to-end trace

- **Tools**: `get_field_status`, `get_observation`, `get_crop_guide`.
- **Handler**: `tools/registry/observability.ts` read paths.
- **Engine mutation**: `agronomy.ts` per-tick `advanceCropStandTick`.
- **Scheduler/Night**: agronomy pass; no separate sorghum Night path.
- **Persisted state**: stand `gddAccrued`, `stage`, `population`, `dailyQuality`,
  `cumulativeQuality`, `etDeficitFactor`, `waterStressKyStage`.
- **Observation**: `get_field_status` publishes `gddAccrued`, `stage`, `daysBehind`,
  `waterStress`, `nitrogenStress`, `nextEnablingTool`, `waterStressKy`,
  `predictedMaturityDay`, `frostEscapeMarginDays`.
- **Ledger/NAV**: none.
- **Invariants**: `assertStateInvariants`.

## Findings

- No sorghum-specific growth/monitoring defect. The catalog `water_sensitivity_peak: boot`
  is not a machine stage; sorghum's published curve is a single shallow overall band, so
  this is consistent with the deliberate drought-hedge design rather than a gap.
