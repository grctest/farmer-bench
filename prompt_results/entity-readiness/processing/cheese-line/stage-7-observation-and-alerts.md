# Stage 7 — Observation and alerts

## Question

Do `get_value_added_status`, `buildObservation` and the spoilage alerts disclose capacity,
batches, age, shelf life and the next enabling tool (`process_value_added_batch`, a sale)?

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Status tool | `tools/registry/value-added-processing.ts:193` `get_value_added_status` | source-verified | phase `*`, read-only; `profiles` (static `PROCESSING_LINES`), `lines` with capacity/used/remaining/resale, `batches` with age/remaining/spoilage share, `finishedLots` with `salePriceCentsPerKg`, `expectedRevenueCents`, `shelfLifeRemainingDays`, `enablingTool` when spoiled/targeted |
| Observation projection | `engine/observe.ts:6534` → `observe-alerts.ts:2619` `valueAddedObservation` | source-verified | `valueAdded` is emitted when the seam exists: `lines` (capacity, used, remaining, yield, shelf life, price, input ids, capital, labour, energy), `batches` (age, daysToExpiry, shelf life, source grade, output qty/value), `finishedLots` (price, value), counts (`lineCount`, `batchCount`, `batchesInFlight`) |
| Alert merge | `engine/observe-views.ts:7637` `...valueAddedAlerts(state)` | source-verified | value-added alerts are merged into the observation alert list |
| Spoilage alert | `observe-alerts.ts:2555`–`2580` | source-verified | `value_added:spoilage`, severity medium, `enablingTool: 'get_value_added_status'`, oldest age/days fields |
| Pending expiry alert | `:2582`–`2612` | source-verified | `value_added:pending_expiry:<batchId>` inside `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7`; severity high within 2 days; `enablingTool: 'sell_direct'`; publishes `deadlineYearIndex` / `deadlineDay`; capped by `MAX_PENDING_EXPIRY_ALERTS` |
| Night notices | `value-added-processing.ts:1364`, `:1384`; `recordNightNotice` | source-verified | id-keyed `VALUE_ADDED_EXPIRY_DEADLINE` (sell_direct) and `VALUE_ADDED_BATCH_EXPIRED` (dispose_expired_finished_good), mirrored to `state.scheduled` and the deadline wall |
| Next enabling tool — process | `engine/profit-opportunities.ts:31`, `:40`, `:194` | source-verified | `build_processing_line` and `process_value_added_batch` are published levers with `requires` text; the observation opportunity slice can surface them |
| Next enabling tool — sale | `get_value_added_status`/alerts | source-verified | finished-good status publishes price and `salePriceCentsPerKg`; the pending-expiry alert names `sell_direct`; the `process_value_added_batch` description names `sell_direct` and `sell_product` |
| Next enabling tool — disposal | `valueAddedObservation` + `get_value_added_status` | source-verified | spoiled finished lot carries `enablingTool: 'dispose_expired_finished_good'` |
| Observation route to status | `observe-alerts.ts:5960` | source-verified | ids beginning `value_added:` map to `get_value_added_status` |

## Trace

- **Public tool**: `get_value_added_status` (no required args, always available).
- **Observation**: `buildObservation` includes `valueAdded` (the compact projection) and the
  merged `alerts` list; `valueAddedAlerts` runs from `observe-views`.
- **State disclosed**: owned lines + capacity + used-today kg, batches + age + shelf-life
  remaining + spoilage share, finished lots + engine price + expected revenue, spoiled flags.
- **Next enabling tool**: `sell_direct` via the expiry alert, `dispose_expired_finished_good`
  via the spoiled flag, `process_value_added_batch`/`build_processing_line` via the
  `get_profit_levers` opportunities.
- **Gap**: `valueAddedObservation` itself does not emit an `enablingTool` for a healthy,
  unsold line/finished lot; the agent must infer `process_value_added_batch` (from the
  opportunity list / tool description) and `sell_direct` (from the alert or the finished-lot
  price readout). Low agent-friction gap, not a dead path.

## Status

- **Outcome: fully functional (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- Caveat: no alert exists for a *fresh* finished lot that is simply unsold; it is only
  surfaced when it enters the 7-day expiry window.

