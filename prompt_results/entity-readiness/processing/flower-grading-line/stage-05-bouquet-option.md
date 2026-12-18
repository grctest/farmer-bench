# Stage 5 — The bouquet value-added option

**Verdict: Partial (Medium FG-03).** Evidence: **source-verified** / **committed-artifact** (register bands).

## Complete trace

| Gate | Evidence | Exact symbol / location | Class |
|---|---|---|---|
| Exposed | `bouquet` is a published `PROCESSING_LINES` profile: 1,800,000c capital, 160 kg/day, 40 min/kg, 60c/kg energy, 0.92 yield, 10-day shelf life, grade `bouquet`, input `flower` (aliases cut_flowers/sunflower_flowers), 4,200c/kg provisional register price. | `value-added-processing.ts#PROCESSING_LINES.bouquet` (`:157-169`) | source-verified |
| Reachable | Requires `build_processing_line kind=bouquet` then `process_value_added_batch` on a flower bunch lot; distinct `processed_bouquet` finished lot. | `tools/registry/value-added-processing.ts:86-176`; `buildProcessingLine` (`:739`) | source-verified |
| Executed | Consumes whole bunches via net-weight conversion; emits `VAL-LOT-<lineId>-...` kg lot with `processedFromLotId`, copied flower grade + `storageQuality`, labour/energy/packaging ledger. | `value-added-processing.ts:913-1189` | source-verified |
| Effective | Own price via `finishedGoodPriceCentsPerKg('processed_bouquet')`; flower goods take the persisted-grade haircut at both outlets. | `value-added-processing.ts#finishedGoodPriceCentsPerKg` (`:206-214`); `market-channels.ts:1197-1222`; `markets.ts:195-207` | source-verified |
| Caller proof | No caller price/grade accepted; cull lots diverted to disposal before processing. | `tools/registry/value-added-processing.ts:121-171` | source-verified |
| As a step of grading | **No** — a second build + second batch with kg capacity, not an option of the grading bench. | `postharvest.ts:500-732` has no bouquet flag | source-verified |

## Evidence matrix

| Required property | Present? | Source |
|---|---|---|
| Optional bouquet assembly consumes graded bunches + packaging | Partial (consumes raw flower bunches; `packaged` optional) | `processValueAddedBatch` |
| Own labour/cost and distinct finished good with own price | Yes | profile + `:1019-1048` |
| Reachable through an exact tool schema | Yes | `valueAddedToolEntries` |
| Cannot mint bouquet free of input bunches | Yes (source lot + provenance required, `:1036-1038`) | `processValueAddedBatch` |
| Source-derived bouquet price | Yes | `finishedGoodPriceCentsPerKg` |
| Integrated as a grading-line option | **No** | bench has no bouquet step |

**Fix:** FG-03 — either add a `bouquet: true` option on the flower grading batch that consumes graded bunches, or publish the documented two-line chain (bench → bouquet line) in `get_value_added_status` with its enabling tools.
