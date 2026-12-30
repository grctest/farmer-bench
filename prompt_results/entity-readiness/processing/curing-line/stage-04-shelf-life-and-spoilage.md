# Stage 4 — Shelf life and spoilage

## Verdict

Pass (source-verified). `advanceProcessingNight` runs on the Night domain pass from `labor-system.ts`, ages the 90-day batch, applies the 0.6 shelf-life haircut exactly once, and posts a matching cash-neutral `losses`/`inventory` entry. Unlike the 365-day canning line, a 90-day shelf life is reachable inside a single 365-day season.

## Evidence scenario

Seed `1`, ruleset `realism_v1`, default opening, 365-day horizon. Not runtime-executed.

## Evidence matrix

| Gate | Public tool / action and schema | Registration and availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence | Result |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_value_added_status`, `dispose_expired_finished_good` (phase `M/A/E`, `markets`) | order 146.3 | `dispose_expired_finished_good` | `disposeExpiredFinishedGood` | Night pass ages first | removed lot/batch after disposal | status shows `spoiled`, `spoilageSharePct`, `enablingTool` | disposal posts `LOT_DISPOSAL_COST_CENTS` (2,500¢) plus remaining book write-off | `tools/registry/value-added-processing.ts:326-370`; `value-added-processing.ts:1413-1491` | source-verified | Pass |
| Aging | `advanceProcessingNight` | called unconditionally on owner-only and hired farms | n/a | marks `spoiled`, haircuts `valueCents × (1 − 0.6)` | `src/farmbench/engine/labor-system.ts:565` inside `runNightDomainPasses` (Night phase) | `batches[].spoiled` flips; `batch.spoiled` guards a second haircut | `valueAddedAlerts` spoilage alert; `VALUE_ADDED_BATCH_EXPIRED` notice | debit `losses`, credit `inventory` for the exact haircut (cash neutral) | `value-added-processing.ts:1299-1350`; `labor-system.ts:551-570` | source-verified | Pass |
| Timing | `SHELF_LIFE_SPOILAGE_SHARE = 0.6`, `shelfLifeDays = 90` | n/a | n/a | `expires = producedYearIndex*365 + producedDay + effectiveShelfLifeDays` | Night `now = yearIndex*365 + day` | `now >= expires` triggers; a day-1 batch expires on day 91 | warning window 7 days → `VALUE_ADDED_CURE_DEADLINE` notice, mirrored to `state.scheduled` | n/a | `value-added-processing.ts:299, 630-665, 1310-1372` | source-verified | Pass |
| Storage modifier | `effectiveShelfLifeDays` | uses `state.structures[].holdingTempC`/`condition` of the lot's `storageStructureId` | n/a | ≤7 °C → ×1.5; ≤12 → ×1.2; ≥21 → ×0.75; failed structure → 1 | read in both gate and alert | derived each read, not persisted | status/alert use the same helper | n/a | `value-added-processing.ts:595-640` | source-verified | Pass |
| Invariant | `assertValueAddedState` | tick hub | n/a | validates batch dates 1..365, shelfLifeDays ≥1, boolean `spoiled`, sequence/high-water | run after every tick | state stays valid | n/a | n/a | `invariants-extra.ts:1030-1100` | source-verified | Pass |
| Observation consistency | `get_value_added_status`, `valueAddedAlerts`, `valueAddedObservation` | `observe.ts:6534-6541`, `observe-views.ts:7637` | n/a | read-only | n/a | sold-batch pruning only at Night | see F-08 | n/a | `value-added-processing.ts:1305-1311` | source-verified | Pass with F-08 caveat |

## Trace narrative

1. Night passes through `labor-system.ts#runNightDomainPasses`, which calls `advanceProcessingNight(next, clock)` at line 565 (both the owner-only and hired-labour branches).
2. `advanceProcessingNight` computes `now = yearIndex*365 + day` and `expiryOrdinal(batch) = producedYearIndex*365 + producedDay + effectiveShelfLifeDays(state, batch)`.
3. An unspoiled batch with `now >= expiry` is marked `spoiled` and its lot's `valueCents` is multiplied by `1 − 0.6` (rounded). The ledger gets one balanced entry: debit `losses`, credit `inventory` for exactly the reduction; nothing else moves cash.
4. A batch with `0 ≤ daysToExpiry ≤ 7` gets one id-keyed `NOTICE-VALUE-ADDED-CURE-DEADLINE-…` (for `curing`) with a `dueYearIndex`/`dueDay` mirror onto `state.scheduled`, naming `sell_direct`.
5. Expired batches get one `NOTICE-VALUE-ADDED-EXPIRED-…` naming `dispose_expired_finished_good`.
6. `finishedGoodSaleGate` blocks the expired lot with `EXPIRED_PRODUCT` until it is disposed. `disposeExpiredFinishedGood` requires `batch.spoiled`, refuses a pledged lot, writes off the remaining book value and posts 2,500¢ disposal once (`value-added-expired-disposal:<lotId>`), then removes the batch.
7. Because the shelf life is 90 days, a batch produced on day 1 expires at ordinal 91 of the same year — the full shelf-life cycle is reachable inside one 365-day season.

## Findings

- F-08 (Low): batches whose output lot was sold stay in the batch table and status/alerts until the next Night's prune.

