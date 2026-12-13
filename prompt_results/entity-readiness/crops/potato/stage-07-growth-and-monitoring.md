# Stage 7 - Growth and monitoring

**Stage verdict: Fully functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Stages run planted -> emergence -> vegetative/tuber initiation -> tuber bulking -> mature/vine kill. Stand
creation, GDD advance, stage ladder, climate advance, effective GDD and photoperiod must work;
`dailyQualityProduct` must be stage-gated; `get_field_status` must publish population, stage, predicted
bulking, water/nitrogen stress, blight pressure and the next enabling tool. A missing blight or stand
observation is a real finding because the agent cannot decide without it.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Stand creation and GDD advance | `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#advanceStandDayWithClimate`, `#effectiveGddForDay` | source-verified |
| Per-tick advance | `src/farmbench/engine/agronomy.ts#createAgronomySystem` -> `advanceCropStandTick`, `quarterlyCropGdd` | source-verified |
| Photoperiod | `agronomy.ts#photoperiodResponseClassForStand` -> `day_neutral` for potato (no vernalization); `phenology.ts#photoperiodFactor` not applied | source-verified |
| Stage-gated quality | `phenology.ts#dailyQualityProduct` from `advanceCropStandTick`; potato stage alias in `get_crop_guide` |
| Blight pressure read | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (`blightPressure`, `blightProtectantWindow`), `src/farmbench/engine/observe-views.ts#potatoFieldCureForecast` (`cureForecast`) | source-verified |
| Water stress readout | `agronomy.ts#waterStressKyDiagnostics` (exported, consumed by observation/view/tool), `src/farmbench/engine/observe-alerts.ts` | source-verified |
| Population/stage/protein | `getFieldStatus` fields | source-verified |

## End-to-end trace

- **Public tool/action:** `get_field_status`, `get_observation`, `get_crop_guide`.
- **Schema/registration/availability:** `observabilityToolEntries`, `observeToolEntries`; phase `*`.
- **Handler:** `getFieldStatus`, `buildObservation`.
- **Engine mutation:** stand GDD/stage/quality.
- **Scheduler/Night caller:** agronomy per phase; quality day closes at Night.
- **Persisted state/invariants:** `CropStand`; `assertStateInvariants`.
- **Observation/alert:** stage, blight pressure/window, cure forecast, water stress, next tool.
- **Ledger/NAV settlement:** growing-crop value.

## Discrepancies

None at this stage. Potato's stages are aliased in the guide while settlement stages stay canonical.
