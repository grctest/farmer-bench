# Stage 3 — Capital lines (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Postharvest and processing lines are capital-posted, unique, capacity-bounded, and NAV-bearing.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| build postharvest line | `engine/postharvest.ts#buildPostharvestLine` | source-verified | supported |
| build processing line | `engine/value-added-processing.ts#buildProcessingLine`, `tools/registry/value-added-processing.ts:24` | source-verified | supported |
| line kind validation | `PostProcessingLineId` guard (`value-added-processing.ts:364`) | source-verified | supported |
| capital posting / NAV | `postLedgerEntry`, `infrastructure-assets.ts`/line records in NAV | source-verified | supported |
| unique ids / capacity | `MAX_PROCESSING_LINES` (`:277`), unique line id | source-verified | supported |
| cash prerequisite | build handler cash gate | source-verified | supported |

**Trace:** `build_postharvest_line`/`build_processing_line` → invokeTool → line record + capital ledger → NAV → observation. Guard paths (duplicate id, over-capacity, insufficient cash) reject non-destructively.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `getLotProvenance`, `processValueAddedBatch` (`packaged` arg now passed), `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`. Historical stage analysis above is retained.
