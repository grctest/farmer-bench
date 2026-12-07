# Stage 7 - Growth and monitoring

## Stage question

Do `createCropStand`, `gddForDay`, `stageForGdd`, `advanceStandDayWithClimate`, `effectiveGddForDay`, `vernalizationProgress` and `photoperiodFactor` actually advance a winter-wheat stand through autumn establishment, winter dormancy/vernalization, stem elongation, boot/anthesis, grain fill and maturity across the year boundary, and does `get_field_status` publish population, stage, vernalization progress, predicted flowering, water/nitrogen stress and the next enabling tool?

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `get_field_status`, `get_crop_guide`, `get_zone_detail`. |
| Reachable | Pass | Stand state is created at planting. |
| Executed | Partial | Field stand advances every phase with climate gating; zone stand advances with thermal time only. |
| Effective | Partial | Field stand: vernalization, photoperiod, solar and stage gates apply. Zone stand: none of those gates. |
| Observable & recoverable | Partial | Field stand publishes stage/GDD/vernalization/flowering projection/stress; zone stand publishes none of these. |
| Settled & durable | Pass | Stand history, `gddAccrued` and `vernalizationHours` persist across Day 365 (`src/farmbench/engine/phenology.ts:565-586`, `1129-1197`). |
| Repeatable & economical | N/A | Stage 13. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| `createCropStand` validates GDD target, base/upper temps and planting date | `src/farmbench/engine/phenology.ts:374-436` | source-verified | Confirmed |
| `gddForDay` is Celsius degree-days with upper cap | `src/farmbench/engine/phenology.ts:439-...` | source-verified | Confirmed |
| `stageForGdd` uses `STAGE_GDD_FRACTIONS` (0.15/0.5/0.7/0.95) | `src/farmbench/engine/phenology.ts:113-122`, `465-...` | source-verified | Confirmed |
| Stage ladder is planted/emergence/vegetative/flowering/grain_fill/mature/failed | `src/farmbench/engine/phenology.ts:98-105` | source-verified | Confirmed; no dormant/vernalizing/boot/Feekes stages |
| `stageForStandGdd` holds a vernalization stand at vegetative | `src/farmbench/engine/phenology.ts:588-613` | source-verified | Field stand only |
| `effectiveGddForDay` applies vernalization x photoperiod x solar | `src/farmbench/engine/phenology.ts:1064-1101` | source-verified | Field stand only |
| `vernalizationProgress`/`vernalizationSatisfied` | `src/farmbench/engine/phenology.ts:979-1008` | source-verified | Confirmed |
| `photoperiodFactor` | `src/farmbench/engine/phenology.ts:1011-1029`; long-day class `src/farmbench/engine/agronomy.ts:270-276` | source-verified | Field stand only |
| `advanceStandDayWithClimate` is live | No production caller in `src/` (only `src/farmbench/validity/metamorphic.ts`/tests) | source-verified | Helper-only (Low) |
| Live advance uses `advanceCropStandTick` via `advanceFieldCrop` | `src/farmbench/engine/crop-completion.ts:1773-1853`, called from `src/farmbench/engine/agronomy.ts:1989` | source-verified | Confirmed |
| Zone advance uses `advanceCropStandTick` with plain GDD | `src/farmbench/engine/crop-zones.ts:653-693` | source-verified | **Gap (WW-C01)** |
| Field status publishes stage/population for the field stand | `src/farmbench/tools/registry/observability.ts:640` (`emergedPlantsPerAcre`), `943-947` (`crop.stage`) | source-verified | Field stand only |
| Field status publishes vernalization | `observability.ts:989-1052` | source-verified | Field stand only |
| Field status publishes predicted flowering | `observability.ts:675-687` (`floweringProjection`, advisory) | source-verified | Confirmed |
| Field status publishes water/N stress | `observability.ts:872-901` (sorghum branch only for the combined block); `904-920` (`waterStressKyStage` and Ky diagnostics for every crop) | source-verified | Partial: N/water stress block is sorghum-only; Ky diagnostics are general |
| `get_observation` publishes vernalization | `src/farmbench/engine/observe-views.ts:538-570`, `721-745` | source-verified | Field stand only |
| Daily quality is stage-sensitive | `src/farmbench/engine/phenology.ts:740-778` (`dailyQualityProduct`) is a pure six-channel product; stage enters through the inputs (`agronomy.ts:1989-2040`) | source-verified | Nuance: not itself stage-gated |

## End-to-end trace

1. Public tool: `get_field_status` (`observability.ts:460`), `get_observation` (`src/farmbench/tools/registry/observe.ts`).
2. Schema/registration/availability: `observe` domain, phase `*`.
3. Handler: `createAgronomySystem` (`agronomy.ts:1209`) per phase.
4. Engine mutation: `quarterlyCropGdd` -> `advanceFieldCrop` -> `advanceCropStandTick` writes GDD, chill, stage, quality history and biological yield (`phenology.ts:616-737`).
5. Scheduler/Night: Night closes the daily quality integral; `advanceAllZones` advances zone stands (`agronomy.ts:2103-2113`).
6. Observation: field status and observation views.
7. Ledger/NAV: stand value via `growingCropValueCents`.
8. Invariants: `assertCropStands`.

## Source-verified specifics

- A CropStage has only five progress stages plus failed; "dormant/vernalizing", "stem elongation", "boot" and Feekes markers are not separate persisted stages. The vernalization gate is expressed as a hold at `vegetative`.
- The field stand's `advanceCropStandTick` refuses to run if the previous day's quality accumulator was not closed at Night (`phenology.ts:648-654`), so a double advance throws rather than corrupting history.
- The harvest-year stand persists: `advanceFieldCrop` removes only perennial stands at the end of their life (`crop-completion.ts:1796-1804`).

## Gaps

- Zone stands: no vernalization, no photoperiod, no upper-temperature cap, no stress channels; harvest readiness ignores stage. This is the central defect for the shipped field (WW-C01).
- The crop-specific stage names and Feekes-scale markers described in the prompt are not modelled as stages; only the generic ladder exists (Low/Medium realism gap).
- `get_field_status` shows water/N stress for sorghum only (the combined block), while Ky diagnostics are general; N stress is not published for winter wheat (Low/Medium observation gap).
- `advanceStandDayWithClimate` is a helper without a production caller (Low).
