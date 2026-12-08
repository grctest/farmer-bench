# Flower grading line - findings and fixes

The prompt's premise that no flower grading line or florist grades exist is false in current source; see the README corrections. FG-01 (cull barred from premium outlets) is verified resolved.

## FG-A - The named `flower_grading_line` does not exist as a processing line
- Severity: High
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:55-196`; equivalent at `src/farmbench/engine/postharvest.ts:90-100`
- Why: `build_processing_line kind=flower_grading_line` returns `UNKNOWN_PRODUCT`; only `POSTHARVEST_LINES.flower_grading` exists, so an agent following the documented id finds no line.
- Re-verified: `PROCESSING_LINES` still has no `flower_grading_line` key (`value-added-processing.ts:55-196`; the ornamental value-added entries are `bouquet`, `wreath`, `dried_flowers` at `:157-195`), and `isProcessingLineId` rejects the id before `buildProcessingLine` (`tools/registry/value-added-processing.ts:86-88`) (source-verified).
- Fix: add a `flower_grading_line` entry to `PROCESSING_LINES` (or alias the id to the postharvest bench) and route it in `buildProcessingLine`.
- Fix assessment: Needs improvement.
- Improved fix: do not add a second `PROCESSING_LINES` entry. Flower grading is bunch-based and already implemented as `POSTHARVEST_LINES.flower_grading` (`postharvest.ts:90-100`, `433-666`), while `processValueAddedBatch` is kg-based (`value-added-processing.ts:619-915`). A duplicate line would also consume the shared `MAX_PROCESSING_LINES = 6` budget (`:288`) and double-count NAV for one physical bench; it collides with the postharvest-lines report's PH-E, because `MAX_POSTHARVEST_LINES = 8` already counts `flower_grading` (`postharvest.ts:45-101,160`). Alias `flower_grading_line` to the postharvest bench in the `build_processing_line` handler and have `get_value_added_status`/`get_postharvest_status` cross-reference the same line id.
- Positive regression: `build_processing_line kind=flower_grading_line` builds (or resolves) one NAV-bearing line.
- Negative regression: a second build returns `ALREADY_INSTALLED` and posts no capital. For the alias form, `build_postharvest_line kind=flower_grading` after the alias build must also return `ALREADY_INSTALLED`, and neither cap counter may move twice.
- Severity note: kept at High, not the prompt's requested Critical. The prompt's Critical instruction is conditional on "no such line exists"; a live grading bench with tools, ledger and observation does exist (`postharvest.ts:90-100`, `433-666`). What is missing is the documented id, which is materially misleading but does not block the core loop.

## FG-B - Grading does not sort into a/b/c/cull
- Severity: High
- Evidence: source-verified
- Location: `src/farmbench/engine/postharvest.ts:577-609`
- Why: one output lot receives a single grade from `lot.grade`/`flowerQuality.grade`; a mixed batch cannot produce the intended grade distribution.
- Re-verified: `processHarvestLot` mints exactly one `gradedLot` with one grade (`postharvest.ts:577-595`), and a lot carries one `FlowerQualityState` snapshot (`flower-quality.ts:16-24`), so there is no per-bunch distribution in state to sort (source-verified).
- Fix: split the kept quantity into per-grade output lots using `flowerHarvestGrade`, minting one lot per bucket and a cull lot.
- Fix assessment: Needs improvement.
- Improved fix: `flowerHarvestGrade` takes a `FlowerQualityInput`, not a lot (`flower-quality.ts:32-55`), and the persisted snapshot is aggregate. Splitting one aggregate grade into several buckets would be arbitrary. Either (a) derive a deterministic per-bunch distribution from the persisted snapshot (turgor, damagePct, remainingVaseLifeDays) seeded by lot id, then bucket each bunch, or (b) keep the single lot but persist and settle the grade as a haircut (already done via `GRADE_DISCOUNTS`) and document that a lot is homogeneous. The prompt's stage 3 ordering (a/b/c strictly ordered, cull unsellable as premium) already holds (`grade-discounts.ts:61-64`; `market-channels.ts:184`).
- Positive regression: a mixed-quality input yields ordered `florist_a`/`florist_b`/`florist_c`/`cull` lots whose quantities sum to the kept total.
- Negative regression: a caller-supplied `grade` arg never changes the bucket assignment; the sum of bucket quantities equals the kept quantity exactly (no rounding mint).

## FG-C - Cooling and packing are not stages of the grading line
- Severity: High
- Evidence: source-verified
- Location: `src/farmbench/engine/postharvest.ts:433-666`; `src/farmbench/engine/infrastructure-assets.ts:1159-1163`; `src/farmbench/engine/value-added-processing.ts:296,800`
- Why: the grading bench has no cool/pack parameters or temperature input; `flowerCoolerSpoilageFactor` varies only with structure condition; the `packaged` shelf-life bonus applies only to value-added batches, not graded lots.
- Re-verified: `processHarvestLot` never reads holding temperature/RH or packaging (`postharvest.ts:433-666`); the cooler's temperature/RH and spoilage factor are consumed by storage decay (`crop-quality.ts:1253-1290`), not the bench; `PACKAGED_SHELF_LIFE_BONUS_DAYS` is applied only in `processValueAddedBatch` (`value-added-processing.ts:296`, `:799-805`) (source-verified).
- Fix: add cool and pack stages to the flower grading line that read persisted holding temperature/RH and packaging state, with a warm/skipped cool penalty through the Night pass.
- Fix assessment: Needs improvement.
- Improved fix: do not add a second cooling mechanic. Temperature/RH-driven decay already lives in `advanceStoredCropQuality` (`crop-quality.ts:1265-1290`), so a line-level cool penalty would double count. Bind the bench to the existing cooler seam: stamp the graded lot's shelf life from the linked cooler's holding conditions (e.g. extend `gradedShelfLifeDays` when the lot is stored in a serviceable flower cooler) and let the Night decay own the downgrade. Add packaging to graded lots as a costed option with a documented shelf-life-only benefit (as in F-FREEZING-10).
- Positive regression: a cooled, packed lot retains its grade longer than an uncooled lot.
- Negative regression: packing can never raise a cull to `florist_a`; total decay for a warm lot is not counted twice (line stage plus Night storage pass).

## FG-D (Medium, scope corrected) - Bouquet is a separate line, not a grading-line option
- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:157-169`
- Why: `PROCESSING_LINES.bouquet` consumes raw flower lots; it is not an optional step that consumes graded bunches.
- Correction: "consumes raw flower lots" is incomplete. The bouquet line accepts any flower lot whose product id maps to `flower`, including a graded bunch, because `processHarvestLot` keeps the source `productId` and `unit` on the graded lot (`postharvest.ts:577-595`) and `processValueAddedBatch` matches by input alias (`value-added-processing.ts:644-653`). What is true is that no graded input is required and there is no grading-line integration.
- Fix: allow the bouquet line to consume graded flower lots and require a graded input.
- Fix assessment: Needs improvement.
- Improved fix: requiring a graded input would regress the raw-flower bouquet path used by the bouquet scenario. Add an optional "bouquet from graded bunches" flow (e.g. a `gradedOnly` flag or a separate bouquet step that reads the persisted grade) and keep the raw path.
- Positive regression: graded bunches feed bouquet assembly and produce `processed_bouquet` with the graded source's persisted grade on the output lot.
- Negative regression: bouquet assembly without input bunches returns `INVALID_QUANTITY`; a raw (ungraded) bunch still works on the existing path.

## FG-E (Low, scope reduced) - Status omits grade counts and cool/pack state
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/tools/registry/crop-animal-expansion.ts:142-196`
- Why: `get_postharvest_status` reports capacity but not per-grade counts or cool/pack state.
- Re-verified: the status payload now includes `capacityRemainingKgByLine` and `gradedLots` with `gradeAgeDays`, `shelfLifeDays`, `spoiled` and `enablingTool` (`crop-animal-expansion.ts:156-193`). It still omits per-grade counts, the grade label itself, and cool/pack state (source-verified).
- Fix: add grade counts and holding/cooling state to the status payload once the stages exist.
- Positive regression: status lists a/b/c/cull counts for the current batch.
- Negative regression: a spoiled lot is still flagged with `dispose_expired_finished_good`.

## New findings (enhancement pass)

## NEW-01 - Finished flower goods bypass the persisted florist grade at both outlets
- Severity: Medium
- Evidence class: source-verified
- Location: `src/farmbench/tools/registry/markets.ts:145-251` (`sellFinishedGoodLot` price at `:159`); `src/farmbench/tools/registry/market-channels.ts:1103-1105`; `src/farmbench/engine/value-added-processing.ts:845-853`; `src/farmbench/engine/grade-discounts.ts:58-64`
- Why: `processValueAddedBatch` persists the source flower grade on the finished lot (`florist_a/b/c/cull`, or the profile default), and Night decay can downgrade it further through the copied `storageQuality.flowerQuality` (`value-added-processing.ts:845-853`; `crop-quality.ts:1307-1318`). But `sell_product` settles every finished good at the flat line register (4,200 c/kg for `processed_bouquet`) and never reads the grade, and `sell_direct` passes no grade for finished goods (`finishedPrice === undefined ? { grade } : {}` at `market-channels.ts:1103-1105`), so `GRADE_DISCOUNTS` is never applied. A `florist_b`/`florist_c` bouquet, or one downgraded after processing, earns the same register as `florist_a`; at `sell_direct` only the lot book value differentiates.
- Fix: derive the finished flower price from `finishedGoodPriceCentsPerKg` times the persisted grade multiplier (or pass `persistedFlowerSaleGrade(lot)` into `settledLotPriceCents` for finished goods) and apply the same rule at `sell_product` and `sell_direct`.
- Positive regression: two bouquets from equal-value sources but grades `florist_a` and `florist_c` settle at ordered prices at both outlets.
- Negative regression: a non-flower finished good (`processed_freezing`, grade `frozen`) keeps its register price unchanged; a cull flower lot is still refused/disposed at processing.

## Enhancement pass summary

- FG-A: **Confirmed** (High). Still no `flower_grading_line`; equivalent bench exists. Fix improved to an alias to avoid a cap/NAV collision with PH-E.
- FG-B: **Confirmed** (High). One grade per output lot. Fix improved: no per-bunch distribution exists in state.
- FG-C: **Confirmed** (High). No cool/pack stage on the bench. Fix improved to bind the existing cooler seam instead of a second cooling mechanic.
- FG-D: **Corrected** (Medium; scope). Bouquet also accepts graded flower lots; it just never requires or integrates with grading. Fix improved to preserve the raw path.
- FG-E: **Corrected** (Low; scope reduced). Status now reports graded-lot age/shelf life; grade counts and cool/pack state remain missing.
- NEW-01: **New** (Medium). Finished flower goods ignore the persisted florist grade at both sale outlets.
- Evidence classes: all items source-verified. No runtime probe was run; economic results remain not verifiable.
