# Stage 7 — Observation and alerts

## Verdict

Partially functional (source-verified). `get_value_added_status` and `buildObservation` expose line capacity, batch age, shelf life and finished-lot register value; `valueAddedAlerts` raises spoilage and pending-expiry alerts with an enabling tool. Healthy state lacks an explicit `nextEnablingTool` hint (F-07), and sold batches can linger until the next Night (F-08).

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Status read | `get_value_added_status` (phase `*`, read-only) | `valueAddedToolEntries` order 146.2; always admitted | status handler | none | each agent round | Reads `valueAdded.lines`, `batches`, `inventory`; `assertValueAddedState` validates state | Returns line capacity/used/remaining, batch `ageDays`, `effectiveShelfLifeDays`, `shelfLifeRemainingDays`, `spoilageSharePct`, finished lots with register price/expected revenue and `spoiled` + `enablingTool` | None | `src/farmbench/tools/registry/value-added-processing.ts:193-319` | source-verified | Pass |
| Observation view | `buildObservation` includes `valueAdded` when seam exists | `observe.ts` builds the view for every round | `buildObservation` -> `valueAddedObservation` | none | each round | Reads persisted line/batch state; no invented fields | `valueAdded.hasLines`, `lineCount`, `maxLines`, `batchCount`, `batchesInFlight`, `spoiledBatches`, `lines` (capacity/remaining/yield/shelf life/price/costs), `batches` (age/daysToExpiry/outputKg/trimLoss), `finishedLots` (value/register price/estimated revenue) | None | `src/farmbench/engine/observe.ts:6537-6545`; `src/farmbench/engine/observe-alerts.ts:2619-2802` | source-verified | Pass |
| Spoilage alert | `valueAddedAlerts` | included in `domainObservationAlerts` | `valueAddedAlerts` | none | each round | Reads `spoiled` flags | Alert `value_added:spoilage`, severity medium, `enablingTool: 'get_value_added_status'` | None | `src/farmbench/engine/observe-alerts.ts:2540-2588` | source-verified | Pass |
| Pending-expiry alert | `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` | included in `domainObservationAlerts` | `valueAddedAlerts` | none | each round | Uses `effectiveShelfLifeDays` and a valid year/day deadline | One alert per batch with `daysToExpiry <= 7`, severity high at <=2 days, `enablingTool: 'sell_direct'` | None | `observe-alerts.ts:2537-2612` | source-verified | Pass |
| Next enabling tool | `buildObservation` opportunity list / status | `profit-opportunities.ts` includes `build_processing_line` and `process_value_added_batch`; `valueAddedObservation` has no next-tool field | observation/opportunity builder | none | each round | Depends on line presence and cash | Opportunities are capped to 8 and may be crowded out; healthy line/lot has no inline next-tool hint (F-07) | None | `src/farmbench/engine/profit-opportunities.ts:33-45, 515-520`; `observe.ts` bounded `opportunities` | source-verified | **F-07 Low** |
| Same-day stale batch | `get_value_added_status` / alerts | reads `valueAdded.batches` unfiltered | handlers | none | `advanceProcessingNight` prunes only at Night | After a same-day sale the batch stays in state until Night | A sold lot may still be listed as in-flight/pending (F-08) | None | `tools/registry/value-added-processing.ts:211-250`; `observe-alerts.ts:2552-2570`; `value-added-processing.ts:1305-1310` | source-verified | **F-08 Low** |

## Trace narrative

- Every round, `buildObservation` calls `valueAddedObservation` when `extendedSystems.valueAdded` exists. The view is a pure projection of persisted lines, batches and finished inventory: capacity, used/remaining kg, yield, shelf life, register price, labour/energy rates, batch age and days to expiry.
- The top-level `alerts` list also runs `valueAddedAlerts`: a count of spoiled batches and one pending-expiry alert per batch. Expired production milestones are also written to the Inbox and mirrored to the deadline wall by `recordNightNotice` during the Night pass.
- The next action is discoverable through `get_profit_levers` / the bounded observation `opportunities` list, which includes `build_processing_line` and, when a line exists, `process_value_added_batch`. This is not an inline `nextEnablingTool` field and can be truncated by the eight-opportunity cap.
- Status and alerts are state-derived and do not trust caller arguments.

## Findings

- F-07 (Low): add an explicit next-enabling-tool hint for healthy lines/lots.
- F-08 (Low): filter sold batches from same-day status and alerts.
