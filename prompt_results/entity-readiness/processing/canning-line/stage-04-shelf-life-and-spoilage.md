# Stage 4 — Shelf life and spoilage

## Verdict

Pass with a horizon caveat (source-verified). `advanceProcessingNight` is called from the shared Night labour pass, ages every active batch, and at 365 days applies the 60% shelf-life haircut with a matching cash-neutral `losses`/`inventory` ledger entry. Within a single 365-day season, an ambient canning lot does not reach that boundary; a hot-store multiplier or a second year does.

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Arithmetic only; no Night was executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_value_added_status`; `dispose_expired_finished_good` | Status read at `*`; disposal at `M/A/E` | status readout; disposal handler | `advanceProcessingNight`; `disposeExpiredFinishedGood` | `createLaborSystem` -> `runNightDomainPasses` -> `advanceProcessingNight` (`labor-system.ts:565`) on both hired and owner-only paths | Batch `spoiled` flag, `producedYearIndex`/`producedDay`, `shelfLifeDays`, packaging bonus; lot value haircut persists | Status reports `shelfLifeRemainingDays`, `spoilageSharePct`; `valueAddedAlerts` reports spoilage and pending expiry | Write-down: debit `losses`, credit `inventory`; disposal: debit `losses` (remaining value + fee), credit `inventory` and `cash` | `src/farmbench/engine/value-added-processing.ts:1299-1450`; `src/farmbench/engine/observe-alerts.ts:2537-2616` | source-verified | Pass with horizon caveat |
| Reachable | A batch past its expiry | `now = yearIndex*365 + day`; `expiry = producedYearIndex*365 + producedDay + effectiveShelfLifeDays` | `advanceProcessingNight` | `expired` filter (not already spoiled) | Night only | `batch.spoiled` persists; a second Night cannot write down twice | Notice `VALUE_ADDED_BATCH_EXPIRED` and warning `VALUE_ADDED_EXPIRY_DEADLINE` | 60% of lot value is written off exactly once | `value-added-processing.ts:1300-1382` | source-verified | Pass |
| Effective multiplier | Holding structure | `finishedShelfLifeMultiplier`: 1.5 at <=7°C, 1.2 at <=12°C, 0.75 at >=21°C, 1.0 above failed condition; 1.0 with no structure | `advanceProcessingNight`, `get_value_added_status`, `finishedGoodSaleGate` | `effectiveShelfLifeDays` used consistently | Same Night | Shelf life uses current structure on both read and gate | Status and alerts derive the same countdown | n/a | `value-added-processing.ts:581-625` | source-verified | Pass |
| Durable and observable | `get_value_added_status` | Read-only | Handler | `advanceProcessingNight` prunes inactive batches and marks spoiled ones | `runTick` invariant check | `assertValueAddedState` validates `spoiled` boolean; lot value remains finite | Pending-expiry alert window = `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` | Cash unchanged by the haircut | `value-added-processing.ts:1299-1382`; `observe-alerts.ts:2537-2588` | source-verified | Pass |

## Source-derived timeline

For a canning batch produced on year 0, day `D` with no holding structure and no packaging:

- Effective shelf life = round(365 × 1.0) = 365 days.
- Expiry ordinal = `0 × 365 + D + 365 = D + 365`.
- In a 365-day run (days 1..365), a batch produced on day 1 expires at ordinal 366 = year 1, day 1. The first season ends before that.
- A batch held in a structure with `holdingTempC >= 21` has effective shelf life 274 days and can expire inside the same year.
- A second year reaches the normal expiry for every first-year batch.
- The pending-expiry alert publishes when `daysToExpiry <= 7`.
- The sale gate computes the same `now >= expires` boundary as the Night pass, so an expired lot is blocked at the outlet even if its Night flag is not visible yet.

## Observation and alerts

- `valueAddedAlerts` reports the number of spoiled batches with `enablingTool: 'get_value_added_status'`.
- Pending batches get one id-keyed alert per batch (`value_added:pending_expiry:<batchId>`), with severity high inside two days and `enablingTool: 'sell_direct'`.
- `advanceProcessingNight` writes a deterministic `NOTICE-VALUE-ADDED-EXPIRY-DEADLINE-<batchId>` notice and mirrors the deadline into `state.scheduled` via `recordNightNotice`.
- Expired batches get `NOTICE-VALUE-ADDED-EXPIRED-<batchId>` with `enablingTool: 'dispose_expired_finished_good'`.

## Findings and caveats

- No defect in the shelf-life mechanism.
- Horizon caveat: the one-year loop cannot exhibit spoilage for an ambient canning lot. A test or persona run that expects spoilage in year 0 must either use a >=21°C holding structure or run a second year.
- F-05 (Medium) applies to recovery hints on the sale outlets, not to the Night write-down itself.
