# Stage 6 — Postharvest interaction

## Question

Do the raw lot's quality and any postharvest line (`wash_pack`, `hydro_cooler`,
`forced_air_cooler`, `grader_sizer`, `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7`) feed the
cheese batch rather than a caller label?

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Raw grade reaches the batch | `processValueAddedBatch` (`value-added-processing.ts:1174`) | source-verified | `sourceGradeFactor = gradeMultiplier(source.grade)` scales `consumedValueCents`; `sourceGrade` persisted on the batch; `preProcessingGrade` stamped on the finished lot |
| Raw grade becomes the finished label | `:1188` | source-verified | `finishedGrade` = source grade when the factor is <1, otherwise the line grade `artisan` |
| Residue test propagates | `:1225` | source-verified | `source.residueTestResult` copied to the finished lot; a failed persisted test blocks intake with `RESIDUE_HOLD_ACTIVE` |
| Withdrawal propagates | `:1017`, `:1080` | source-verified | `sourceWithdrawalUntilTick` and herd withdrawal probe read the consumed lot's source herd only |
| Quality/lien quarantine intake | `:965`–`:1000` | source-verified | `lotGradeHoldQuarantineBlock`, `lienSaleStatusForLot`, `UNSOUND_LOT_GRADES` gate a raw lot before processing |
| `POSTHARVEST_LINES` | `postharvest.ts:47` | source-verified | wash/pack, hydro-cooler, forced-air cooler, grader/sizer, flower grading |
| Postharvest lot minting | `postharvest.ts:508` `processHarvestLot` | source-verified | grades a **crop** lot into a `*-GRADED` lot with 7-day dated life, `postharvestProduceGrade` ceiling |
| `POSTHARVEST_PROCESSING_WINDOW_DAYS` | `postharvest.ts:185` | source-verified | 7-day age window capping the postharvest processed-mass day keys; does not apply to value-added lines |
| Does a postharvest line feed a cheese batch? | input gate `rawInputProductId` (`:252`) | source-verified | **no**: cheese accepts `milk`; crop / graded crop lots map to `produce` and are refused `UNKNOWN_PRODUCT` |
| `crop-quality.ts` helpers | `harvestGradeForCrop`, `publishedTestWeightBandForCrop` | source-verified | crop-only; not reachable for milk |
| Caller label resistance | `:1244` `ignoredArgs` | source-verified | caller `grade` key is echoed as ignored; the persisted lot grade is the only input |

## Trace

- **Raw quality path (live for cheese)**: `manage_livestock` collect mints a milk lot with a
  persisted `grade` (premium/standard/utility from `milkGrade`), `milkFatPct`, `milkProteinPct`,
  `scc` and `netPriceMultiplier`. `processValueAddedBatch` reads `source.grade` through
  `gradeMultiplier`, scales the booked value, stamps `sourceGrade` on the batch and
  `preProcessingGrade` on the output lot, copies `residueTestResult`, and inherits the source
  herd's withdrawal tick.
- **Postharvest lines (not applicable to this entity)**: `wash_pack`, `hydro_cooler`,
  `forced_air_cooler`, `grader_sizer` operate on harvested crop lots. They cannot feed the
  cheese line because its only accepted input is `milk`; the postharvest window constant is a
  capacity-counter bound for crop lots, unrelated to the `cheese` batch.
- **Caller label**: never reaches the batch grade or value.

## Status

- **Outcome: partially functional (source-verified)**.
- The raw-quality and residue/withdrawal path is live and state-derived.
- By design, the named postharvest lines do not apply to the cheese line; the prompt's
  postharvest interaction for cheese reduces to the shared raw-lot quality path.
- Finding F-06: milk grade labels collide with the canonical beef/crop discount table
  (`standard` = 0.28; unknown `premium`/`utility` = 0.05), so the grade-to-value mapping does
  not preserve the milk quality ordering. Finding F-03: the finished price ignores the source
  grade, so the batch's raw-quality consequence is limited to book value, not sale price.

