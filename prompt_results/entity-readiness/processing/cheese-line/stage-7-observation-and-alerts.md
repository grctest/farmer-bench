# Stage 7: Observation and alerts

Verdict: **Pass** · Evidence class: **source-verified**

## Evidence matrix

| Gate | Evidence | Symbol / line |
|---|---|---|
| Exposed | `get_value_added_status` phase `'*'` read-only; spoil/dispose tools available | `tools/registry/value-added-processing.ts:177-325` |
| Reachable | No prerequisites; agent can call in any phase | `availableToolsForState:1054-1088` |
| Executed | `buildObservation` projects `valueAddedObservation` and `valueAddedAlerts` | `observe.ts#buildObservation`; `observe-alerts.ts:2229-2301,2304-...` |
| Effective | Discloses capacity, used kg, batches, age, shelf-life remaining, spoilage share, engine price/revenue | `registry/value-added-processing.ts:188-300`; `observe-alerts.ts:2323-2340` |
| Observable | Spoilage + pending-expiry alerts with deadlines and enabling tools; Night deadline notices on wall | `observe-alerts.ts:2240-2299`; `value-added-processing.ts:1279-1303` |
| Settled | Expected revenue uses engine register price only; spoiled lots report 0 | `registry/value-added-processing.ts:245-267` |
| Repeatable | Notice ids keyed by batch, so repeated Nights update rather than duplicate | `recordNightNotice:348-...`; `:1284,1297` |

## Complete trace

- **Public tool / action & schema:** `get_value_added_status` (phase `'*'`, readOnly), keys `_action, lineId, batchId` in the provider schema (`input-schema-fallbacks.json`). `dispose_expired_finished_good` for spoiled lots.
- **Registration & availability:** `valueAddedToolEntries:177-325`; no placeholder; `providerVisibleTools` exposes; phase `'*'` for the status read.
- **Handler:** `get_value_added_status` builds `batchReadout` (ageDays, shelfLifeRemainingDays, spoilageSharePct, packagingCostCents), `lines` (label, capacity, usedTodayKg, resale, auction settlement), `profiles: PROCESSING_LINES`, and `finishedLots` (engine price, expected revenue, shelf life, spoilage, enabling tools) — `registry/value-added-processing.ts:187-302`.
- **Engine mutation:** read-only; no state write.
- **Scheduler / Night caller:** Night `advanceProcessingNight` writes expiry/deadline notices (`value-added-processing.ts:1281-1303`); `recordNightNotice` mirrors due dates into `state.scheduled` for the deadline wall (`:348-...`).
- **Persisted state & invariants:** observations derived from `extendedSystems.valueAdded` and inventory; no new state; notice ids stable.
- **Observation / alert:** `valueAddedAlerts` emits `value_added:spoilage` → `get_value_added_status` and `value_added:pending_expiry:<batch>` → `sell_direct` with `deadlineDay`, `deadlineYearIndex`, age and days-to-expiry (`observe-alerts.ts:2255-2299`); `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` (`:2226`) is the live driver; `valueAddedObservation` publishes full capacity/line/batch/finished-lot readout (`:2304-2431`); `noticeEnablingTool` normalizes hints (`tools.md`).
- **Ledger / NAV settlement:** `expectedRevenueCents = round(engine price × lot.quantity)` and is zero for spoiled/expired lots (`registry/value-added-processing.ts:263-267`); this is advisory (`settlementInput: false` convention per `lat.md/tools.md`), while the actual sale uses the engine price (stage 5).
- **Exact source symbol:** `src/farmbench/tools/registry/value-added-processing.ts#get_value_added_status` handler; `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts`, `#valueAddedObservation`, `#VALUE_ADDED_PENDING_EXPIRY_DAYS`; `src/farmbench/engine/value-added-processing.ts#recordNightNotice`.

## Notes

- The status tool names the next enabling tools directly: `dispose_expired_finished_good` for spoiled lots (`registry/value-added-processing.ts:280-285`), `process_value_added_batch` for flower-age lots (`:286-298`), and alerts name `sell_direct` (`:2289`).
- The prior caveat about `VALUE_ADDED_PENDING_EXPIRY_DAYS` not driving the alert is confirmed resolved (`:2241-2248`).
- No finding in this stage.
