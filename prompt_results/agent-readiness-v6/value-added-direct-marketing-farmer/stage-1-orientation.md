# Stage 1 — Orientation

Verdict: **Fully supported by source** (runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `get_value_added_status`, `get_postharvest_status` (`crop-animal-expansion.ts`), `get_observation` (`observe.ts`), `get_profit_levers` (`profit-levers.ts`), `get_upcoming_obligations` (`finance.ts`) — one entry each (source-verified) |
| Reachable | Pass | Read-only tools (source-verified) |
| Executed | Pass | `get_value_added_status` projects lines, batches, finished lots and engine prices (source-verified) |
| Effective | Pass | Engine-controlled `finishedGoodPriceCentsPerKg` per finished product; `valueAddedAlerts` reports spoilage (source-verified) |
| Observable/recoverable | Pass | `get_value_added_status` includes lot value and expected revenue (source-verified) |
| Settled/durable | n/a | Read-only stage |
| Repeatable/economical | Pass | Reads derive from current state (source-verified) |

## Trace

`get_value_added_status` (`tools/registry/value-added-processing.ts:110`) publishes owned lines, batches, `PROCESSING_LINES` profiles and finished lots with `salePriceCentsPerKg` and `expectedRevenueCents` from `finishedGoodPriceCentsPerKg`. `valueAddedAlerts` (`engine/observe-alerts.ts:1413`) is aggregated by `observe-views.ts:2900` into `buildObservation`. No runtime probe was run.
