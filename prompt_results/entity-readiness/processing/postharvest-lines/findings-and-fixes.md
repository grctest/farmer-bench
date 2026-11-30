# Findings and fixes — Postharvest lines (`postharvest`) (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench`. Prior findings are treated as leads only; every open finding below was re-derived from current source. Verdict: **Partially functional**. Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.

## Resolved since the prior audit

The following previously-open findings no longer reproduce in current source. Each is closed by the named current symbol:

- CF1-CF5 are resolved: repeat build refuses `ALREADY_INSTALLED`, the lien gate keys the resolved lot id, repeat source lineage is refused, `get_value_added_status` publishes `PROCESSING_LINES`, and spoilage posts one cash-neutral ledger entry.
- PH-02/PH-04 drift is resolved: `postharvest.ts#postharvestProduceGrade` and `crop-quality.ts#harvestGradeForCrop` derive grade from lot/crop state with no caller price argument.
- `observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS` now drives the pending-spoilage alert.
- PH-01 is addressed: one graded gate is shared by all outlets; `POSTHARVEST_PROCESSING_WINDOW_DAYS`/`POSTHARVEST_GRADED_SHELF_LIFE_DAYS` and `pruneProcessedDays` are the dated authorities; PH-03 duplicate-batch guard is live.

## Open findings

### VF4 — Low — Packaged shelf-life bonus is not reachable from the provider-visible tool schema

source-verified. `engine/value-added-processing.ts#processValueAddedBatch` applies `PACKAGED_SHELF_LIFE_BONUS_DAYS = 7` when `packaged` is true, and the tool handler reads `input['packaged']` (`tools/registry/value-added-processing.ts:54`). However the generated closed input schema (`tools/registry.ts#exportToolSchemas` / `input-schema-fallbacks.ts#fallbackArgKeysFor`) does not list `packaged`, so a provider cannot pass it; `additionalProperties: false` rejects it.

**Fix:** Add `packaged` to `TOOL_ARG_KEYS_BY_NAME['process_value_added_batch']` (or a hand-written schema) so the exported schema admits it.

**Positive regression:** A tool call with `packaged: true` is accepted and the finished lot carries `packagingState` and +7 shelf-life days.  
**Negative regression:** With `packaged` omitted or spoofed the batch remains unpackaged; no caller price or grade argument changes the outcome.

## Verdict and evidence chain

- **Overall: Partially functional.**
- **Technical support:** partially supported — PH-01 is addressed by the single graded gate shared by spot, elevator, logistics and Night outlets, and grade/price keys are state-derived; the packaged shelf-life bonus tool exposure remains.
- **Economic results:** source-only; no fixed-seed profitability claim is made.
- **Current authorities traced:** `engine/value-added-processing.ts#buildProcessingLine/#processValueAddedBatch/#advanceProcessingNight`, `engine/postharvest.ts#postharvestProduceGrade`, `engine/crop-quality.ts#harvestGradeForCrop/#publishedTestWeightBandForCrop`, `engine/infrastructure-assets.ts#FLOWER_COOLER_CAPITAL_CENTS`, `engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`, `tools/registry/value-added-processing.ts#process_value_added_batch`
- **Runtime:** none re-probed; committed artifacts are dated evidence only.
