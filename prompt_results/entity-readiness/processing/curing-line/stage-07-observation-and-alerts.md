# Stage 7 — Observation and alerts

## Verdict

Partial (source-verified). `get_value_added_status`, `valueAddedObservation` (inside `buildObservation`) and the value-added alerts disclose capacity, batches, age, shelf life, spoilage share, register price and expected revenue, and the spoilage/expiry alerts name an enabling tool. A healthy line/lot state has no explicit `process_value_added_batch`/`sell_direct` next-tool hint, and sold batches remain visible until the next Night (F-08).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Status tool | `get_value_added_status` (phase `*`, `field_work`) | order 146.2 | `get_value_added_status` | read-only | n/a | reads lines/batches/inventory | `lines` (used/remaining kg, capacity, resale), `batches` (age, effective life, remaining, spoilage share, packaging), `profiles: PROCESSING_LINES`, `finishedLots` (register price, expected revenue, batch link, spoiled flag) | n/a | `tools/registry/value-added-processing.ts:193-325` | source-verified | Pass |
| Observation view | `get_observation` (`buildObservation`) | `src/farmbench/engine/observe.ts:6534-6541`, type at `4785` | n/a | read-only | n/a | `valueAdded` field is present whenever the seam exists | lines, batches, finishedLots, `maxLines`, `lineCatalog` | n/a | `observe-alerts.ts:2619-2802`; `observe.ts:5509+` | source-verified | Pass |
| Spoilage alert | `valueAddedAlerts` | included in the alert fan-in (`observe-views.ts:7637`) | n/a | read-only | n/a | keyed `value_added:spoilage` | message names `get_value_added_status`, severity `medium` | n/a | `observe-alerts.ts:2540-2590` | source-verified | Pass |
| Pending-expiry alert | `valueAddedAlerts` with `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` | alert fan-in | n/a | read-only | n/a | one alert per batch id `value_added:pending_expiry:<batchId>` with a wrapped `deadlineYearIndex`/`deadlineDay` | message says sell through direct; `enablingTool: sell_direct`; severity high ≤2 days | n/a | `observe-alerts.ts:2592-2617` | source-verified | Pass |
| Deadline notices | `advanceProcessingNight` → `recordNightNotice` | Night | n/a | read-only during day | writes `NOTICE-VALUE-ADDED-CURE-DEADLINE-…` for curing and `NOTICE-VALUE-ADDED-EXPIRED-…` | mirrored into `state.scheduled` with `dueYearIndex`/`dueDay` | notice text names `sell_direct`; expired names `dispose_expired_finished_good` | n/a | `value-added-processing.ts:1350-1400`; `recordNightNotice` at `353-390` | source-verified | Pass |
| Next enabling tool | status/observation/alert | n/a | n/a | n/a | n/a | `enablingTool` only on flower lots and spoiled lots | no `process_value_added_batch` hint while healthy; profit opportunities carry `process_value_added_batch`/`sell_direct` but the 8-item observation slice may drop them | n/a | `tools/registry/value-added-processing.ts:255-300`; `profit-opportunities.ts:33-45` | source-verified | **F-08 (Low)** |
| Sold-batch hygiene | status + alerts | n/a | n/a | read unfiltered `valueAdded.batches` | pruning only in `advanceProcessingNight` | a sold batch can still be listed until the next Night | F-08 | n/a | `value-added-processing.ts:1305-1311` | source-verified | **F-08 (Low)** |

## Trace narrative

1. `get_value_added_status` derives each batch's `ageDays`, `effectiveShelfLifeDays`, `shelfLifeRemainingDays`, `spoilageSharePct` (60 when spoiled/expired), and expected revenue (`register price × quantity`, zero when spoiled/expired).
2. `valueAddedObservation` is embedded in `buildObservation` under `valueAdded`, so a text-only agent sees line capacity, used/remaining kg, the yield/shelf-life/price profile, batch age and days to expiry, and the finished lots.
3. `valueAddedAlerts` raises a spoilage alert (`get_value_added_status`), per-batch pending-expiry alerts (`sell_direct`, with deadline day), and reports `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7`.
4. On Night, `advanceProcessingNight` writes the cure-deadline notice for a curing batch inside the warning window (and the expired notice once settled) and mirrors the deadline onto `state.scheduled` so the deadline wall shows it.
5. Nothing populates a "next tool" hint for a healthy line or unspoiled finished lot; the profit-opportunities catalog has `process_value_added_batch` and `sell_direct`, but the observation only shows eight and may omit them.

## Findings

- F-08 (Low): no next-tool hint in healthy state; sold batches linger until Night.

