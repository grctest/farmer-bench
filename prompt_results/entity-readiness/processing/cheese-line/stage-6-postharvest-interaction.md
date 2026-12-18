# Stage 6: Postharvest interaction

Verdict: **Partial** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol / line |
|---|---|---|
| Exposed | Post-harvest tools (`process_harvest_lot`) and value-added tools live in separate registries; `cheese` input is `milk` | `crop-animal-expansion.ts`; `PROCESSING_LINES.cheese.inputProductId:66` |
| Reachable | `wash_pack`, `hydro_cooler`, `forced_air_cooler`, `grader_sizer` are buildable crop lines; `POSTHARVEST_PROCESSING_WINDOW_DAYS = 7` | `postharvest.ts#POSTHARVEST_LINES:46-102`, `#POSTHARVEST_PROCESSING_WINDOW_DAYS:184` |
| Executed | `processHarvestLot` grades a crop lot from persisted state via `postharvestProduceGrade` | `postharvest.ts:500-732`, `:107-126,649-651` |
| Effective | Raw lot quality/withdrawal blocks the cheese batch; raw grade does not set the cheese grade | `value-added-processing.ts:940-954,1120-1125` |
| Observable | Graded lot shelf life, expiry gate and disposal exposed | `postharvest.ts:739-...`; `gradedLotSaleGate:481-...` |
| Settled | Graded lot value premium posted; batch consumes real kg | `postharvest.ts:676-699`; `value-added-processing.ts:1039-1048` |
| Repeatable | Re-grading/processing an already-worked lot refused with `ALREADY_GRADED` | `postharvest.ts:528-535` |

## Complete trace

- **Public tool / action & schema:** `process_harvest_lot` (post-harvest, `crop-animal-expansion.ts`) and `process_value_added_batch` (`registry/value-added-processing.ts:108-176`). Cheese intake path is `manage_livestock action:collect product=milk unit=kg`, not a harvest tool (`:116` description).
- **Registration & availability:** post-harvest and value-added tools are separate entries; no shared lot-selector seam between them beyond inventory.
- **Handler:** `processHarvestLot(state, lotId, lineId, clock)` (`:500-505`); `processValueAddedBatch(state, lineId, lotId, clock, packaged)` (`:887-893`).
- **Engine mutation:** `processHarvestLot` mints a `*-GRADED` crop lot with `grade = postharvestProduceGrade(lot, profile.grade)` and a 7-day dated life (`:643-661`), charging labour/energy (`:594-600,676-699`). `processValueAddedBatch` stamps `processedFromLotId`, inherits only the herd withdrawal tick (`:931-954,1065-1069`), and grades non-flower output `profile.grade` (`:1120-1125`).
- **Scheduler / Night caller:** `advancePostharvestNight` at `labor-system.ts:535`; `advanceProcessingNight` at `:533`. The 7-day postharvest window is applied by `advancePostharvestNight`/`gradedLotSaleGate`, not by the cheese batch.
- **Persisted state & invariants:** graded lots carry `gradedAtYearIndex/Day`, `gradedShelfLifeDays`, `sourceLotId` (`:168-...`); `isGradedLotId` intake gate refuses expired graded sources at `processValueAddedBatch:903-908`.
- **Observation / alert:** `postharvestAlerts`/graded-lot shelf-life alerts (`observe-alerts.ts:2452-2497`); value-added quality readouts in `get_value_added_status`.
- **Ledger / NAV settlement:** graded-lot premium posted to `other_income` (`postharvest.ts:684-697`); finished-good value is booked at consumed value + cost (`value-added-processing.ts:1047-1048`).
- **Exact source symbol:** `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES`, `#postharvestProduceGrade`, `#processHarvestLot`, `#POSTHARVEST_PROCESSING_WINDOW_DAYS`; `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch`.

## Notes

- **Structural finding:** a `cheese` raw input is `milk` from a dairy herd, not a crop harvest lot, so none of `wash_pack`/`hydro_cooler`/`forced_air_cooler`/`grader_sizer` can process it; the 7-day `POSTHARVEST_PROCESSING_WINDOW_DAYS` applies only to graded produce. This stage is therefore only partially applicable to cheese, and the applicable part — persisted source quality reaching the finished lot — is **not** satisfied: the source grade/storage quality is carried only for flower lots (`value-added-processing.ts:1120-1128`). This is tracked as **F-02 (Medium)**; no duplicate finding is raised here.
- PH-02/PH-04 are confirmed resolved: grade now derives from lot/crop state (`postharvestProduceGrade:107-126`, `harvestGradeForCrop:crop-quality.ts:2738-2752`), so no caller price argument can forge a grade.
- A caller cannot bypass quality with a label: caller `grade`/price keys on `process_value_added_batch` are echoed in `ignoredArgs` (`registry/value-added-processing.ts:159-164`), and an expired graded lot is refused before any mutation (`value-added-processing.ts:903-908`).
