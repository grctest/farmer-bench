# Stage 7 — Observation and alerts (butter)

Verdict: **Fully functional** (one sale-hint defect recorded as F-08). All claims **source-verified**.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Status tool exposed | Pass | `get_value_added_status` (read-only, `field_work`, `phase: '*'`, order 146.2) publishes lines, batches, profiles and finished lots with `salePriceCentsPerKg`, `expectedRevenueCents`, age, shelf-life remaining, spoilage share and recovery hint (`tools/registry/value-added-processing.ts:180-304`) | source-verified |
| Observation slice | Pass | `buildObservation` includes `valueAdded: valueAddedObservation(...)` (`observe.ts#buildObservation:4013+`, `:4667`); `valueAddedObservation` publishes capacity, `usedTodayKg`, `remainingKg`, yield, shelf life, register price, capital, batch age/days-to-expiry and output lot truth (`observe-alerts.ts:2303-2400+`) | source-verified |
| Spoilage alert | Pass | `valueAddedAlerts` emits `value_added:spoilage` with `get_value_added_status` enabling tool and oldest age (`observe-alerts.ts:2240-2269`) | source-verified |
| Pending-expiry alert | Pass | `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` drives one alert per batch with `ageDays`, `daysToExpiry`, `requires`, `deadlineDay` and `enablingTool: 'sell_direct'` (`:2226`, `:2241-2299`) — **resolved since prior audit** | source-verified |
| Deadline wall | Pass | `recordNightNotice` mirrors id-keyed expiry/cure notices into `state.scheduled` with `dueYearIndex`/`dueDay` and non-payable `amountCents: null` (`value-added-processing.ts:348-389`, `:1279-1303`); `scheduledDeadline` projects them (`tools.md`) | source-verified |
| Next enabling tool | Pass (status/alerts) / Partial (sale rejection) | Status and Night notices name `sell_direct` / `dispose_expired_finished_good`; `sell_direct`'s own expired-lot rejection names `get_food_safety_status` and `sell_product` omits a hint — F-08 | source-verified |
| Read-only | Pass | Status handler returns the same `state` and posts nothing (`:235-303`) | source-verified |

## Complete trace

- **Public tool / schema:** `get_value_added_status` takes no mutation arguments.
- **Registration / availability:** one entry, `phase: '*'`, no `available` predicate; always provider-visible.
- **Handler / engine mutation:** none; projection only.
- **Scheduler / Night caller:** the deadline rows it surfaces are written by `advanceProcessingNight` through the shared Night pass (stage 4).
- **Persisted state / invariant:** reads `state.extendedSystems.valueAdded`, `state.inventory`, `state.structures`, `state.notices`, `state.scheduled`; `assertNoticeStableIdReemission` guards duplicate notice ids on the summary tier (`tick.ts:110-115`).
- **Ledger / NAV:** none; `expectedRevenueCents` is zero for spoiled/expired lots, so the desk never promises spoiled cash.
- **Observation / alert:** `valueAddedObservation` and `valueAddedAlerts`; deadline notices in `observe-alerts.ts#scheduledDeadline`.
- **Repeatability:** derived entirely from persisted state; repeated reads are identical for an unchanged state. No runtime observation was probed.
