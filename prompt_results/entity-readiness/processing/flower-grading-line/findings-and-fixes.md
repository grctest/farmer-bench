# Findings and fixes — flower grading line

Ranking: **Critical 3, High 4, Medium 4, Low 1** (12 findings). Every finding is **source-verified**; none is runtime-probed. "Fix" names the exact file/symbol to change; each finding carries a positive and a negative regression scenario. No source file was modified by this audit.

## Critical

### FGRD-01 — No flower grading line in either line catalog
`src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES:38` defines `cheese:39`, `butter:52`, `canning:65`, `freezing:88`, `curing:111`; no `flower_grading_line`. `src/farmbench/engine/postharvest.ts#POSTHARVEST_LINES:29` has only wash/cool/grader profiles in kg/day. `buildProcessingLine:427` refuses an unknown kind before any capital posting.
- **Fix:** add a `flower_grading_line` profile to `PROCESSING_LINES:38` with capital cost, `capacityBunchesPerDay`, staged `grade→cool→pack`, optional `bouquet`, labour/energy/packaging rates and shelf life; add a matching `buildProcessingLine:427` path and expose it once through `tools/registry/value-added-processing.ts#valueAddedToolEntries`.
- **Positive scenario:** one priced line is built, carries a NAV-bearing structure and accepts a flower bunch lot.
- **Negative scenario:** a second build of the same kind returns `ALREADY_INSTALLED` before posting cash.

### FGRD-02 — No florist grade derived from persisted stem quality
`src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:19` and `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS:46` have no `florist_a/b/c/cull`. `POSTHARVEST_LINES:29` uses a static `grade:'A'`; nothing reads stem length, bloom openness, damage or pollination.
- **Fix:** implement a deterministic grade function in the flower-line module that reads persisted stem quality, returns strictly ordered `florist_a/b/c/cull`, writes the grade on the output lot, and never accepts a caller grade; add the four rows to the grade table.
- **Positive scenario:** a high-quality bunch grades `florist_a` and a damaged bunch grades lower from persisted state.
- **Negative scenario:** a caller-supplied `grade:'florist_a'` on poor stems is ignored, and packing cannot upgrade a cull.

### FGRD-03 — No bouquet value-added output
`src/farmbench/engine/value-added-processing.ts#finishedGoodPriceCentsPerKg:145` prices only `processed_<known line>`; `processValueAddedBatch:503` has no bunch-plus-packaging recipe. No bouquet lot, price or tool exists.
- **Fix:** add a `bouquet` line/profile with its own labour, packaging cost and `salePriceCentsPerKg`, consume graded bunches plus a packaging input through `processValueAddedBatch:503`, and price through `finishedGoodPriceCentsPerKg:145`.
- **Positive scenario:** assembling a bouquet consumes graded bunches and packaging and mints a distinct value-added lot with a source-derived price.
- **Negative scenario:** a bouquet call without input bunches returns a specific code and mints nothing.

## High

### FGRD-04 — No flower-specific caller-proof price at any outlet
`sell_direct` (`tools/registry/market-channels.ts:290`) and `sell_product` (`tools/registry/markets.ts:639`) correctly ignore caller prices for processed goods, but no flower product id or florist grade reaches them; `settledLotPriceCents:123` has no flower lot.
- **Fix:** register florist product ids priced from `finishedGoodPriceCentsPerKg:145`/`GRADE_DISCOUNTS:19`, route every florist outlet through `settledLotPriceCents:123`, and reject a cull sold as a premium grade.
- **Positive scenario:** grade a earns strictly more than b/c at both direct and spot outlets, with price computed from persisted grade.
- **Negative scenario:** a caller price argument is ignored or rejected with `VALIDATION_ERROR`; cash changes only by the engine quote.

### FGRD-05 — Line is not an enabling tool for florist sales
`tools/registry.ts#availableToolsForState:714` and `engine/observe.ts#buildObservation:2280` have no flower-line predicate or view; raw bunches could reach a sale outlet ungraded.
- **Fix:** add a graded/packed-batch predicate to `availableToolsForState:714` and a line view in `buildObservation:2280`; make florist sale handlers refuse raw bunches with `NOT_GRADED` and an `enablingTool`.
- **Positive scenario:** only graded and packed bunches can be sold to a florist buyer.
- **Negative scenario:** a raw bunch sale is refused non-destructively and the observation names the processing tool.

### FGRD-06 — Generic postharvest lines use kg and generic grade A
`POSTHARVEST_LINES:29` profiles are kg/day with `grade:'A'`; `processHarvestLot:370` trims and upgrades a generic grade. A cut-flower bunch lot cannot route into the line in bunch units.
- **Fix:** add a bunch-unit path in `processHarvestLot:370` for the flower line, keyed on `cut_flowers`/`sunflower_flowers`, with a capacity boundary and no bushel/kg fallback for flower lots.
- **Positive scenario:** a cut-flower lot enters the line and retains its cut date and stem quality through grading.
- **Negative scenario:** a grain or oilseed `sunflower` lot is refused with `WRONG_CROP` and no batch is created.

### FGRD-07 — No flower shelf-life decay with price consequence
`advanceProcessingNight:732` and `advancePostharvestNight:532` age known lots; `advanceStoredCropQuality:935` has no flower band. No decayed flower grade reaches `settledLotPriceCents:123`.
- **Fix:** add a flower batch shelf-life band to `advanceProcessingNight:732` from persisted holding conditions, write the decayed grade to the batch/lot, and feed it into `settledLotPriceCents:123`.
- **Positive scenario:** a cool, packed lot holds grade while a warm lot slides to cull and prices lower.
- **Negative scenario:** a stale batch is refused at sale with a specific code rather than silently priced as grade a.

## Medium

### FGRD-08 — No flower labour/energy/packaging rate stack
`VALUE_ADDED_LABOUR_CENTS_PER_MINUTE:217` and `PROCESSING_LINES:38` energy fields are live for known lines only; no flower batch cost posts through `postLedgerEntry:141`.
- **Fix:** add published flower labour/energy/packaging rates to the line profile and post exactly once per batch from persisted batch size; include the result in `scoreFarmRun:968`.
- **Positive scenario:** a batch posts one balanced cost entry for labour, energy and packaging.
- **Negative scenario:** a repeat call with the same batch stamp posts nothing and a zero-cost label is ignored.

### FGRD-09 — No line NAV or disposal accounting
`computeNav:757`/`computeDetailedNav:1484` and `assertValueAddedState:863` have no flower line to value or validate on disposal.
- **Fix:** once FGRD-01 lands, ensure the line structure is counted once, any resale is condition-driven, and `assertStateInvariants:102` holds across build, intake and disposal.
- **Positive scenario:** NAV includes the line once and a sale replaces rather than adds to its value.
- **Negative scenario:** a disposed line cannot contribute to NAV and a forged lot id is rejected.

### FGRD-10 — No flower batch state invariants
`assertValueAddedState:863` validates known lines and batches; no flower stage, grade count or shelf-life field is validated.
- **Fix:** extend `assertValueAddedState:863` with bounded flower batch fields (stage ordinal, grade enum, bunch count, cut date, shelf-life stamp) through the invariant hub `assertStateInvariants:102`.
- **Positive scenario:** a valid flower batch survives a tick and a snapshot round-trip.
- **Negative scenario:** an out-of-range grade or negative bunch count fails fast and names the flower-line subsystem.

### FGRD-11 — No line observation
`buildObservation:2280` publishes generic value-added status; no line capacity, batch, grade counts or next enabling tool is available for flowers.
- **Fix:** add a flower-line block to `buildObservation:2280` sourced from line state with `tool`/`requires` labels for intake, grading and sale.
- **Positive scenario:** the agent sees current batch, grade counts, shelf life and the next tool before committing.
- **Negative scenario:** a stale or failed line raises a named alert with a recovery tool.

## Low

### FGRD-12 — Generic grade A is not a florist grade
`POSTHARVEST_LINES:29` publishes `grade:'A'` for every profile, and the design docs (`lat.md/crop-operations.md:47`) describe generic grading. No florist text exists in the current docs or source.
- **Fix:** documentation owner records the florist a/b/c/cull ladder once implemented; this audit does not modify `lat.md/`.
- **Positive scenario:** published docs match the implemented florist ladder and no reader mistakes grade A for florist a.
- **Negative scenario:** a stale grade A label is reported as documentation drift, not as a hidden flower loop.
