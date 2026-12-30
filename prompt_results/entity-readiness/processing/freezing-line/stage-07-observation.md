# Stage 7 — Observation and alerts

Gate result: **Partial** — capacity, batches, age, shelf life, price and the next enabling
tool are disclosed; the deadline wall can retain stale rows (FRZ-06) and the zero-day expiry
hint is wrong (FRZ-07).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Status tool | `get_value_added_status` (`tools/registry/value-added-processing.ts:193`), phase `'*'`, `readOnly` | source-verified |
| Capacity disclosed | status `lines[].capacityKgPerDay`, `usedTodayKg`, `resaleValueCents`, `resaleSettlement`; observation `lines[].remainingKg`, `yieldRatio`, `labourCentsPerMinute` | source-verified |
| Batches disclosed | status `batches[]` with `ageDays`, `effectiveShelfLifeDays`, `shelfLifeRemainingDays`, `spoilageSharePct`, `packagingCostCents`; observation `batches[]` with `outputLotId`, `sourceLotId`, `sourceGrade`, `processedKg`, `daysToExpiry`, output quantity/value/grade | source-verified |
| Price disclosed | status `finishedLots[].salePriceCentsPerKg` (register), `expectedRevenueCents`; observation `finishedLots[].registerPriceCentsPerKg`, `estimatedRevenueCents` | source-verified |
| Next enabling tool | status sets `enablingTool: dispose_expired_finished_good` for spoiled lots; process result adds `redirect: ['sell_direct']` for freezing; pending-expiry alerts enable `sell_direct` | source-verified |
| Observation slice | `buildObservation` (`observe.ts:5509`) attaches `valueAdded: valueAddedObservation(...)` when the seam exists (`observe.ts:6534`) | source-verified |
| Spoilage alert | `valueAddedAlerts` (`observe-alerts.ts:2540`) `value_added:spoilage`, `enablingTool: get_value_added_status` | source-verified |
| Pending-expiry alert | `value_added:pending_expiry:<batchId>` for `daysToExpiry` 0..`VALUE_ADDED_PENDING_EXPIRY_DAYS` (7), deadline, enabling `sell_direct` | source-verified |
| Deadline wall mirror | `recordNightNotice` (`value-added-processing.ts:353`) mirrors `NOTICE-VALUE-ADDED-*` into `state.scheduled`, projected by `scheduledDeadline` | source-verified |
| Stale mirror | no removal on sale/disposal → **FRZ-06** | source-verified |
| Zero-day hint | alert still suggests `sell_direct` when the gate blocks → **FRZ-07** | source-verified |
| Lineage view | `observationLineage` (`observe.ts:5030`) emits `sourceLotId`/`outputLotId`/`batchId` rows | source-verified |

## Trace

- **Public tool**: `get_value_added_status` (read-only, argument-free).
- **Handler**: tools/registry/value-added-processing.ts:193-325; reads
  `state.extendedSystems.valueAdded` and `state.inventory`.
- **Engine mutation**: none.
- **Scheduler/Night caller**: no alert for a build; Night emits expiry/cure-deadline and
  expired notices.
- **Persisted state**: batch `spoil`/`age` computed from persisted `producedYearIndex`,
  `producedDay`, `shelfLifeDays`, structure condition and `holdingTempC`.
- **Observation/alert**: `valueAdded` slice is part of `Observation`; alerts merge through
  `domainObservationAlerts` (`observe-views.ts:7637`).
- **Ledger/NAV**: none at read time.

## Defects

- **FRZ-06** — after a finished batch is sold (or disposed), `state.scheduled` still carries
  its `value_added_expiry_deadline` row; `scheduledDeadline` does not filter by live batch, so
  the wall shows an overdue deadline for a lot the agent already sold.
- **FRZ-07** — at `daysToExpiry === 0` the pending-expiry alert still says “sell through the
  direct channel” while `finishedGoodSaleGate` already returns `EXPIRED_PRODUCT`.
- `valueAddedObservation` truncates `finishedLots` at 40 rows (`slice(0, 40)`) with no
  `total` count, which is a low-volume cap note only (300 kg/day → one lot per call, well
  under 40 for a year of normal use).
