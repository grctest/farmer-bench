# Flower grading line - findings and fixes

The prompt's premise that no flower grading line or florist grades exist is false in current source; see the README corrections. FG-01 (cull barred from premium outlets) is verified resolved.

## FG-A - The named `flower_grading_line` does not exist as a processing line
- Severity: High
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:55-196`; equivalent at `src/farmbench/engine/postharvest.ts:90-100`
- Why: `build_processing_line kind=flower_grading_line` returns `UNKNOWN_PRODUCT`; only `POSTHARVEST_LINES.flower_grading` exists, so an agent following the documented id finds no line.
- Fix: add a `flower_grading_line` entry to `PROCESSING_LINES` (or alias the id to the postharvest bench) and route it in `buildProcessingLine`.
- Positive regression: `build_processing_line kind=flower_grading_line` builds one NAV-bearing line.
- Negative regression: a second build returns `ALREADY_INSTALLED` and posts no capital.

## FG-B - Grading does not sort into a/b/c/cull
- Severity: High
- Evidence: source-verified
- Location: `src/farmbench/engine/postharvest.ts:577-609`
- Why: one output lot receives a single grade from `lot.grade`/`flowerQuality.grade`; a mixed batch cannot produce the intended grade distribution.
- Fix: split the kept quantity into per-grade output lots using `flowerHarvestGrade`, minting one lot per bucket and a cull lot.
- Positive regression: a mixed-quality input yields ordered `florist_a`/`florist_b`/`florist_c`/`cull` lots whose quantities sum to the kept total.
- Negative regression: a caller-supplied `grade` arg never changes the bucket assignment.

## FG-C - Cooling and packing are not stages of the grading line
- Severity: High
- Evidence: source-verified
- Location: `src/farmbench/engine/postharvest.ts:433-666`; `src/farmbench/engine/infrastructure-assets.ts:1159-1163`; `src/farmbench/engine/value-added-processing.ts:296,800`
- Why: the grading bench has no cool/pack parameters or temperature input; `flowerCoolerSpoilageFactor` varies only with structure condition; the `packaged` shelf-life bonus applies only to value-added batches, not graded lots.
- Fix: add cool and pack stages to the flower grading line that read persisted holding temperature/RH and packaging state, with a warm/skipped cool penalty through the Night pass.
- Positive regression: a cooled, packed lot retains its grade longer than an uncooled lot.
- Negative regression: packing can never raise a cull to `florist_a`.

## FG-D - Bouquet is a separate line, not a grading-line option
- Severity: Medium
- Evidence: source-verified
- Location: `src/farmbench/engine/value-added-processing.ts:157-169`
- Why: `PROCESSING_LINES.bouquet` consumes raw flower lots; it is not an optional step that consumes graded bunches.
- Fix: allow the bouquet line to consume graded flower lots and require a graded input.
- Positive regression: graded bunches feed bouquet assembly and produce `processed_bouquet`.
- Negative regression: bouquet assembly without input bunches returns `INVALID_QUANTITY`.

## FG-E - Status omits grade counts and cool/pack state
- Severity: Low
- Evidence: source-verified
- Location: `src/farmbench/tools/registry/crop-animal-expansion.ts:142-180`
- Why: `get_postharvest_status` reports capacity but not per-grade counts or cool/pack state.
- Fix: add grade counts and holding/cooling state to the status payload once the stages exist.
- Positive regression: status lists a/b/c/cull counts for the current batch.
- Negative regression: a spoiled lot is still flagged with `dispose_expired_finished_good`.
