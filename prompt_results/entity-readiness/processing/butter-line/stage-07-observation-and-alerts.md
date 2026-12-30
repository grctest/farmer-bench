# Stage 7 — Observation and alerts

## Question

Do `get_value_added_status`, `buildObservation` and the spoilage alerts disclose
capacity, batches, age, shelf life and the next enabling tool
(`process_value_added_batch`, a sale)?

## Evidence matrix

| Gate | Tool / source symbol | Evidence class | Result |
|---|---|---|---|
| Status tool | `get_value_added_status` (`tools/registry/value-added-processing.ts:193`) | source-verified | read-only, phase `*`; returns `lines`, `batches`, `profiles`, `finishedLots` |
| Capacity disclosure | `lines[].capacityKgPerDay`, `usedTodayKg`, `resaleValueCents` (`:220-255`) | source-verified | reads the day-keyed `processedTodayKgByLine`; 0 when the day key is stale |
| Batch disclosure | `batches[].{batchId,ageDays,effectiveShelfLifeDays,shelfLifeRemainingDays,spoilageSharePct,spoiled}` (`:199-219`) | source-verified | derived from persisted production day and `effectiveShelfLifeDays` |
| Finished-lot disclosure | `finishedLots[].{salePriceCentsPerKg,expectedRevenueCents,batchId,shelfLifeDays,shelfLifeRemainingDays,spoilageSharePct}` (`:260-315`) | source-verified | `salePriceCentsPerKg` reads `finishedGoodPriceCentsPerKg`; `expectedRevenueCents` = register × kg |
| Spoiled hint | `finishedLots[].spoiled`, `enablingTool: dispose_expired_finished_good` (`:300-308`) | source-verified | only when `batch.spoiled === true` |
| Missing next step | `get_value_added_status` for an unspoiled line/lot | source-verified | no structured `enablingTool` for `process_value_added_batch` or a sale on non-flower lots (only flower lots get `enablingTool: process_value_added_batch` at `:307-311`) |
| Observation seam | `buildObservation` (`observe.ts:5509`, `:6537`) | source-verified | adds `valueAdded: valueAddedObservation(...)` when `extendedSystems.valueAdded` exists |
| Observation contents | `valueAddedObservation` (`observe-alerts.ts:2619-2795`) | source-verified | `hasLines`, `lineCount`, `maxLines`, `batchCount`, `batchesInFlight`, `spoiledBatches`, per-line capacity/yield/shelf life/price/cost bands, per-batch age/daysToExpiry/output, `finishedLots` (cap 40) with register price and `estimatedRevenueCents`, and `lineCatalog` |
| Spoilage alert | `valueAddedAlerts` (`observe-alerts.ts:2540`) | source-verified | `value_added:spoilage`, `enablingTool: get_value_added_status`, severity medium, with oldest age/days-to-expiry |
| Pending expiry alert | `:2565-2614` | source-verified | `value_added:pending_expiry:<batch>`, deadline day/year, `requires: sell within N day(s)`, `enablingTool: sell_direct`, severity high within 2 days |
| Threshold | `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` (`:2537`) | source-verified | drives the pending-expiry window (caveat confirmed wired) |
| Night notices | `recordNightNotice` (`:1389`, `:1401`) + `scheduledDeadline` | source-verified | `VALUE_ADDED_EXPIRY_DEADLINE` / `VALUE_ADDED_BATCH_EXPIRED` on the inbox and deadline wall |
| Profit opportunities | `profit-opportunities.ts:34-44`, `:192-195`, `:515-520` | source-verified | `build_processing_line` and `process_value_added_batch` levers exist; the batch lever requires an owned line |
| Alert routing | `mergeAlertsById` includes `valueAddedAlerts` (`observe-views.ts:7637`) | source-verified | alerts are merged by id |

## Trace

- **Readout**: `get_value_added_status` is callable in every phase and needs no seam;
  before the seam exists it returns `lines: []`, `batches: []` and the full `profiles`
  table.
- **Observation**: the observation's `valueAdded` block is rebuilt each round from
  persisted state; no caller input is trusted.
- **Alerts**: pending-expiry alerts point at `sell_direct` (the working sale outlet);
  the sticky spoilage alert points at `get_value_added_status`; the Night notice for
  the expired batch points at `dispose_expired_finished_good`.
- **Gaps**: a finished butter lot in its healthy window has no machine-readable
  `enablingTool` for `process_value_added_batch` (only the description text and the
  profit-opportunity list carry it).

## Status

- **Outcome: functional with minor gaps (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- **Finding L-02**: the status/observation readouts omit a structured next-step
  `enablingTool` for unspoiled processed lots and idle lines.
- **Finding L-04**: `get_value_added_status`'s schema admits `lineId`/`batchId` but
  the handler ignores them and always returns the whole seam.
