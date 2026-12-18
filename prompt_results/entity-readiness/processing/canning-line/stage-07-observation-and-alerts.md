# Stage 7 — Observation and alerts

Verdict: **Pass** — capacity, batches, age, shelf life, price and next enabling tools are disclosed from persisted state. All current claims **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Result | Evidence class | Exact source symbol |
|---|---|---|---|
| Exposed | `get_value_added_status` phase `*`, read-only; no dedicated "action" args | source-verified | `registry/value-added-processing.ts:178-184` |
| Reachable | Callable in every phase; no domain prerequisite | source-verified | `registry.ts#availableToolsForState :1054-1088`, `#TOOLS_BY_PHASE :983-999` |
| Effective | Publishes owned lines (capacity, used today, resale), batch age/remaining life/spoilage share, finished-lot price/expected revenue | source-verified | `registry/value-added-processing.ts:187-303` |
| Observation alerts | Spoilage and pending expiry from the `valueAdded` seam only; `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` | source-verified | `observe-alerts.ts#valueAddedAlerts :2229-2301`, constant `:2226` |
| Next enabling tool | `process_value_added_batch`, `sell_direct`, `dispose_expired_finished_good` published as `enablingTool` | source-verified | `observe-views-slices.ts:275`; `profit-opportunities.ts:41`; `observe-alerts.ts:2260`, `:2289`; `lifecycle-chains.ts:369-405` |
| Deadline wall | Night notices mirror due year/day into `state.scheduled`; `scheduledDeadline` projects them | source-verified | `value-added-processing.ts#recordNightNotice :348-389`; `observe-alerts.ts#scheduledDeadline`; `lat.md/tools.md#Observations` |
| BuildObservation | `valueAddedObservation` folds into the compact observation with advisory/persisted basis labels | source-verified | `engine/observe-alerts.ts#valueAddedObservation :2304-2400`; `engine/observe.ts#buildObservation` |
| Tool-reference integrity | Published hints resolved against provider-visible names (the one gap, a phantom release hint, is stage 8 F-02) | source-verified | `engine/enabling-tool-integrity.ts#validateRegisteredToolReference`; `registry.ts:972-975` |

## Complete trace

- **Public tool/action and exact schema.** `get_value_added_status` (field_work, `*`, `readOnly: true`) with generated identity/filter args; phase-index includes `*` in all five windows (`registry.ts:983-999`).
- **Registration / availability predicate.** Single entry order 146.2 (`registry/value-added-processing.ts:178-184`), admitted via `isAgentAdmitted` (`registry.ts:962-964`) and kept by `availableToolsForState` (`:1054-1088`); not in `LIVESTOCK_ONLY_TOOLS`.
- **Handler.** `registry/value-added-processing.ts:187-303`: `now = yearIndex*365 + day`; batches get `ageDays`, `shelfLifeRemainingDays`, `spoilageSharePct` (60% when spoiled/expired), `packagingCostCents`; lines get `label`, `capacityKgPerDay`, `usedTodayKg`, `resaleValueCents`, `resaleSettlement: auctionSettlement(resaleValueCents)`; finished lots get `salePriceCentsPerKg`, `expectedRevenueCents`, `batchId`, shelf life and spoilage share, plus a `dispose_expired_finished_good` hint when spoiled. `profiles: PROCESSING_LINES` is published in full (`:241`).
- **Engine mutation.** None. Every field is derived from `extendedSystems.valueAdded`, `state.inventory`, `state.structures` and the static profile table.
- **Scheduler/Night caller.** `recordNightNotice` writes expiry and cure notices from `advanceProcessingNight` (`value-added-processing.ts:1279-1303`); `valueAddedAlerts` reads the same seam each observation rebuild (`observe-alerts.ts:2229-2301`).
- **Persisted state and invariants.** `notices[].dueYearIndex`/`dueDay` are declared by module augmentation (`value-added-processing.ts:301-314`); `state.scheduled` mirrors non-payable deadline rows (`:377-388`). `assertNoticeStableIdReemission` checks stable ids (`invariants.ts`, `state/invariants-notice-dedup.ts`).
- **Observation/alert.** `valueAddedAlerts` emits `value_added:spoilage` (tool hint `get_value_added_status`) and `value_added:pending_expiry:<batch.id>` with `deadlineDay`, `deadlineYearIndex`, `ageDays`, `daysToExpiry` and enabling tool `sell_direct` (`observe-alerts.ts:2251-2300`). `valueAddedObservation` publishes each line's capacity and price and each batch's lineage/value (`observe-alerts.ts:2323-2400`). `profit-opportunities.ts:41` and `observe-views-slices.ts:275` name `process_value_added_batch` for raw produce; `lifecycle-chains.ts:369-405` publishes the value-added duty chain with `get_value_added_status`, `process_value_added_batch`, `sell_direct`/`sell_product` and `dispose_expired_finished_good`.
- **Ledger/NAV settlement.** Observation is read-only; `expectedRevenueCents` is explicitly a projection from the engine register price times lot quantity, not a posted amount (`registry/value-added-processing.ts:264-267`).

## Limits

- No runtime probe of the provider prompt/observation trimming; this audit certifies that the projection code exists and is wired, not that a model saw it in a seeded run.
- One advertised hint is not a live tool (`decommission_processing_line`): it is emitted by `sell_structure`, not by the value-added observations covered here, and is recorded as High F-02 in stage 8.
