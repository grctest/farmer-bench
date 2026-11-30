# Findings and fixes — Flower grading line (`cut_flowers`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- FG-01 is resolved: cull bunches are barred from premium florist outlets and no caller price argument exists at any outlet.
- Cooler capital is now the single exported `FLOWER_COOLER_CAPITAL_CENTS` authority in `engine/infrastructure-assets.ts` (re-exported by `infrastructure-service.ts`).
- `observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS` exposes pending spoilage from `hold_flowers` on the alert path; FG-03 was prompt id/authority drift.

## Open findings

### FG-02 — Medium — Cooling/packing is not bound to the grading line

source-verified (renewed trace). `hold_flowers` and the packaging arg are accepted by the tool layer, but the graded line and cooler are not bound as a single prerequisite chain, so the advertised cooling step can be invoked without the graded line/cooler state that should gate it.

**Fix:** Bind `hold_flowers`/packing to the resolved graded lot and owned `flower_cooler` in `engine/value-added-processing.ts` before the shelf-life extension is applied.

**Positive regression:** A graded bunch held with an owned cooler extends shelf life and posts one cost.  
**Negative regression:** A cull bunch or a farm without a cooler is refused with a specific code and posts no cash.

### FG-04 — Medium — Packaged shelf-life/packaging helper has no live caller from the public tool

source-verified. `engine/value-added-processing.ts#processValueAddedBatch` honours `packaged`, but `packaged` is absent from the generated closed schema, so `tools/registry/value-added-processing.ts#process_value_added_batch` cannot receive it.

**Fix:** Declare `packaged` in the tool's admitted input keys so it is exported and dispatcher-validatable.

**Positive regression:** A provider call with `packaged: true` yields `packagingState` and the +7-day bonus.  
**Negative regression:** An undeclared `packaged` key is rejected without mutating state; no NAV mint.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — FG-01 is resolved (cull bunches barred from premium florist outlets, no caller price argument), cooler capital is a single exported authority and pending spoilage is alerted; cooling/packing binding and the packaged helper remain.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
