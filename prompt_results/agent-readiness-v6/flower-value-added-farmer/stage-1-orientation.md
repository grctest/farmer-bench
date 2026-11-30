# Stage 1 — Orientation (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

The agent can see raw/finished lots, line ids, daily capacity, shelf life, spoilage, prices, and the next enabling tool.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| value-added status | `get_value_added_status` (`tools/registry/value-added-processing.ts:93`) | source-verified | supported |
| postharvest status | `get_postharvest_status`, `engine/postharvest.ts` | source-verified | supported |
| consolidated observation / enabling tools | `engine/observe.ts#buildObservation` | source-verified | supported |
| profit levers | `get_profit_levers` | source-verified | supported |
| upcoming obligations/deadlines | `get_upcoming_obligations`, `domainObservationAlerts` | source-verified | supported |

**Trace:** read-only entries → `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`; availability via `availableToolsForState`; dispatch via `invokeTool` + validation/normalization.

**Verdict: supported (no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `getLotProvenance`, `processValueAddedBatch` (`packaged` arg now passed), `PROCESSING_LINES`, `finishedGoodPriceCentsPerKg`. Historical stage analysis above is retained.
