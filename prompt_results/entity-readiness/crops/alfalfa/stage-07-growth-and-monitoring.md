# Stage 7 - Growth and monitoring

**Stage verdict: Partially functional (source-verified).**
**Evidence basis:** source-only; runtime **not re-probed**.

## Intended reality

Stages run planted -> establishment -> vegetative -> bud -> bloom -> dormancy, repeated per cut across years. Stand creation, GDD, stage ladder, climate advance, effective GDD and photoperiod must advance the stand, `dailyQualityProduct` must be stage-gated, and `get_field_status` must publish population, stand age, stage per cut, predicted bloom, water stress and the next enabling tool. `alfalfaEstablishmentFactor` in year 1 and `alfalfaStandAgeFactor` (-8%/year after year 1, floor 0.65) must be read by the decision path.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Stand creation/advance | `src/farmbench/engine/phenology.ts#createCropStand`, `#gddForDay`, `#stageForGdd`, `#stageForStandGdd`, `#advanceStandDayWithClimate`, `#effectiveGddForDay` | source-verified |
| Per-tick pass | `src/farmbench/engine/agronomy.ts#createAgronomySystem` -> `advanceCropStandTick`, `quarterlyCropGdd` | source-verified |
| Per-cut reset | `src/farmbench/engine/crop-completion-harvest.ts` perennial branch (`gddAccrued: 0`, `cutIndex + 1`) | source-verified |
| Stand-age factor | `src/farmbench/engine/crop-quality.ts#alfalfaStandAgeFactor` (-8%/yr, floor 0.65), consumed in `agronomy.ts:2002` and `#alfalfaForageQuality` | source-verified (ALF-03) |
| Establishment factor | `crop-quality.ts#alfalfaEstablishmentFactor` -> `crop-completion.ts:1049` | source-verified |
| Field status | `src/farmbench/tools/registry/observability.ts#getFieldStatus` (stand age, expected cuts, cuts per year, stand life, forage stage via `alfalfaForageStageForGdd`) | source-verified |
| Photoperiod | `agronomy.ts#photoperiodResponseClassForStand` -> `day_neutral`; `phenology.ts#photoperiodFactor` not applied | source-verified |
| Stage-gated quality | `phenology.ts#dailyQualityProduct` | source-verified |

## End-to-end trace

- **Public tool/action:** `get_field_status`, `get_observation`, `get_crop_guide`.
- **Schema/registration/availability:** `observabilityToolEntries`, `observeToolEntries`; phase `*`.
- **Handler:** `getFieldStatus`, `buildObservation`.
- **Engine mutation:** GDD/stage/quality/cut index.
- **Scheduler/Night caller:** agronomy; quality day closes at Night.
- **Persisted state/invariants:** `CropStand` (perennial), `cutIndex`.
- **Observation/alert:** stand age, expected cuts, forage stage, water stress.
- **Ledger/NAV settlement:** perennial stand value.

## Discrepancies

- **ALF-01 (High):** four cuts × 1,000 GDD does not fit the season, so the per-cut stage cycle cannot repeat four times.
- **ALF-03 (Medium):** stand-age factor double-applied at harvest.
- **ALF-09 (Low):** the 0.65 floor is unreachable before the four-year stand expiry.
