# 1 Orientation — Partially functional (source-verified)

| Tool/action | Registration / availability | Handler → engine | Persisted / observation | Gate |
|---|---|---|---|---|
| `get_value_added_status` (phase `*`, readOnly) | `tools/registry/value-added-processing.ts:valueAddedToolEntries` order 146.2; in `TOOL_REGISTRY` (`tools/registry.ts:161`); `providerVisibleTools` = non-placeholder (`registry.ts:771`) | reads `extendedSystems.valueAdded.lines/batches`, inventory `VAL-LOT-*`; price via `engine/value-added-processing.ts:finishedGoodPriceCentsPerKg`; spoiled ⇒ `expectedRevenueCents:0`, `enablingTool:dispose_expired_finished_good` | no mutation | Exposed ✓ |
| `get_postharvest_status` (phase `*`) | `tools/registry/crop-animal-expansion.ts:cropAnimalExpansionToolEntries` order 143; registry `:194` | reads `postharvest.lines/processedKg`; `capacityRemainingKgByLine`; graded lots with `gradeAgeDays/shelfLifeDays/spoiled`, enablingTool `sell_direct` | no mutation | Exposed ✓ |
| `get_observation` | `tools/registry/observe.ts` | `engine/observe.ts:buildObservation`; `engine/observe-alerts.ts:valueAddedAlerts` (spoiled + ≤7d pending, enabling `sell_direct`/`get_value_added_status`), `valueAddedObservation` (line/batch/spoiled counts only) | alerts live-checked via `observe-views.ts:3415` | Observable ✓ (partial: observation valueAdded summary omits per-lot expiry; status tools fill it) |
| `get_profit_levers` | `tools/registry/profit-levers.ts:21` | `engine/profit-opportunities.ts` checks `valueAdded.lines.length>0` (`:513,:769`) | read | ✓ |
| `get_upcoming_obligations` | `tools/registry/finance.ts:940` | finance obligations projection | read | ✓ (generic, not processing-specific) |

Trace: `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas (registry.ts:771,837) → availableToolsForState (745; sell_product livestock-gated, value-added tools ungated beyond phase M/A/E or *) → validateToolArgs (runner/tool-validation.ts:106; generated closed schemas installed at :15) → invokeToolCore (runner/dispatcher.ts:1362-1363)`.

Gaps: `valueAddedObservation` (observe-alerts.ts:2025) exposes only counts —
no shelf-life dates, capacity remaining, or engine prices in `get_observation`;
agent must call `get_value_added_status`. Medium friction, not a blocker.
Daily capacity for processing lines is in `PROCESSING_LINES` profiles returned
by `get_value_added_status`; postharvest remaining capacity is explicit.
