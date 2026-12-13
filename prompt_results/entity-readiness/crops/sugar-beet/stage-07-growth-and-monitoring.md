# Stage 7 - Growth and monitoring

**Stage verdict: Fully functional (source-verified) on the whole-field path.**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Stages run planted -> emergence -> vegetative -> root bulking -> mature across 1,550 GDD. Stand creation,
GDD advance, stage ladder, climate advance, effective GDD and photoperiod must work; `dailyQualityProduct`
must be stage-gated; `get_field_status` must publish population, stage, predicted root bulking, water/N
stress and the next enabling tool. A missing sucrose trajectory is a real finding.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Stand creation / GDD / stages | `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#advanceStandDayWithClimate`, `#effectiveGddForDay` | source-verified |
| Per-tick advance | `src/farmbench/engine/agronomy.ts#createAgronomySystem` -> `advanceCropStandTick`, `quarterlyCropGdd` | source-verified |
| Photoperiod | `agronomy.ts#photoperiodResponseClassForStand` -> `day_neutral` for sugar beet; `phenology.ts#photoperiodFactor` not applied | source-verified |
| Stage-gated quality | `phenology.ts#dailyQualityProduct` from `advanceCropStandTick` | source-verified |
| Sucrose/tare trajectory published | `src/farmbench/tools/registry/observability.ts#getFieldStatus` -> `sugarBeetQuality` (`sugarContentPct`, `tarePct`, `grade`, `valueFactor`, `rootBulkingStage: 'grain_fill'`) | source-verified |
| Water stress readout | `agronomy.ts#waterStressKyDiagnostics` consumed by observation/view/tool | source-verified |
| Zoned stand basis | `src/farmbench/engine/crop-zones.ts#ZONE_GDD_BASE_C.sugar_beet = 5` vs catalog 4.4 | source-verified (SGB-02) |

## End-to-end trace

- **Public tool/action:** `get_field_status`, `get_observation`, `get_crop_guide`.
- **Schema/registration/availability:** `observabilityToolEntries`, `observeToolEntries`; phase `*`.
- **Handler:** `getFieldStatus`, `buildObservation`.
- **Engine mutation:** stand GDD/stage/quality.
- **Scheduler/Night caller:** agronomy per phase; quality day closes at Night.
- **Persisted state/invariants:** `CropStand`; `assertStateInvariants`.
- **Observation/alert:** sugar/tare/grade projection, water stress, next tool.
- **Ledger/NAV settlement:** growing-crop value.

## Discrepancies

- **SGB-02 (High):** zoned sugar beet uses a 5 C GDD base instead of the catalog 4.4 C (whole-field path uses the catalog).
