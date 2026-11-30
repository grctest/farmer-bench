# Stage 5 — Shelf life and packaging (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Dated shelf life and one-time spoilage are live; the packaging shelf-life bonus exists in the engine but is not selectable via the public tool.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| Night pass (owner-only) | `engine/value-added-processing.ts#advanceProcessingNight` | source-verified | supported |
| spoilage share | `SHELF_LIFE_SPOILAGE_SHARE` (`:283`) | source-verified | supported |
| graded flower shelf life | `postharvest.ts#POSTHARVEST_GRADED_SHELF_LIFE_DAYS` | source-verified | supported |
| status readout | `get_value_added_status` | source-verified | supported |
| packaging state / bonus | `packagingState` (`:391`), `PACKAGED_SHELF_LIFE_BONUS_DAYS` (`:285`), applied at `:727-731` | source-verified | **VA-04 (open, partial)** |
| packaging exposed in tool | `process_value_added_batch` invoke passes only 4 args (`tools/registry/value-added-processing.ts:54-59`) | source-verified | **VA-04 (open)** |

**Trace:** Night → shelf-life countdown → one-time `SHELF_LIFE_SPOILAGE_SHARE` haircut → persisted lot value → observation/alert (`valueAddedAlerts`, `postharvestAlerts`). Packaging cannot be toggled from the agent surface, so the persona's packaging step has no live effect.

**Verdict: partial — VA-04 (Medium).** Fix and regression scenarios in `findings-and-fixes.md`. Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: VA-04 resolved — public tool now accepts and passes `packaged`. Current symbols: `getLotProvenance`, `processValueAddedBatch` (`packaged` arg now passed), `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`. Historical stage analysis above is retained.
