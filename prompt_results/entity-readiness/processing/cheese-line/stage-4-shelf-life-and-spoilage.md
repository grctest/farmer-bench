# Stage 4 — Shelf life and spoilage

## Question

Does `advanceProcessingNight` (called from `labor-system.ts`) age finished stock and apply
`SHELF_LIFE_SPOILAGE_SHARE = 0.6` past the 60-day life, so an old cheese lot visibly loses
value?

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Shelf life per batch | `ProcessBatchState.shelfLifeDays` (`value-added-processing.ts:1204`) | source-verified | 60 days for cheese (`PROCESSING_LINES.cheese.shelfLifeDays`), +7 if packaged |
| Storage multiplier | `finishedShelfLifeMultiplier` (`:614`), `effectiveShelfLifeDays` (`:633`) | source-verified | cooler ≤7°C → 1.5×; ≤12°C → 1.2×; ≥21°C → 0.75×; failed structure → 1×; persists via lot's `storageStructureId` |
| Night caller | `labor-system.ts:565` `advanceProcessingNight`, inside `runNightDomainPasses` | source-verified | live caller; `labor` tick system (`systems.ts:222`) runs every tick and invokes the night passes when `completedClock.phase === 'night'` (Night→Morning close) |
| Expiry rule | `value-added-processing.ts:1303` | source-verified | `now = yearIndex*365 + day`; expires when `now >= producedYear*365 + producedDay + effectiveShelfLifeDays` |
| Spoilage share | `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`:299`) | source-verified | a spoiled lot keeps 40% of book value; 60% is written off |
| Write-down posting | `:1322` | source-verified | one cash-neutral `losses` debit / `inventory` credit for the summed haircut; nothing else moves |
| Idempotence | `batch.spoiled` guard (`:1306`) | source-verified | a second Night does not write the same batch down again |
| Batch flag | `:1356` | source-verified | spoiled batches get `spoiled: true` |
| Notices | `:1364`, `:1384` | source-verified | `NOTICE-VALUE-ADDED-EXPIRY-DEADLINE-<batchId>` (`VALUE_ADDED_EXPIRY_DEADLINE`, enabling `sell_direct`) and `NOTICE-VALUE-ADDED-EXPIRED-<batchId>` (`VALUE_ADDED_BATCH_EXPIRED`, enabling `dispose_expired_finished_good`); stable ids update in place |
| Deadline wall | `recordNightNotice` (`:353`) | source-verified | mirrors the deadline into `state.scheduled` so the observation's deadline wall shows it |
| Observation / alerts | `observe-alerts.ts:2540` `valueAddedAlerts`; `valueAddedObservation` | source-verified | spoiled alert (`get_value_added_status`); pending-expiry alert within `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` (`sell_direct`); `get_value_added_status` reports `shelfLifeRemainingDays`, `spoilageSharePct`, `spoiled`, `enablingTool` |
| Disposal exit | `disposeExpiredFinishedGood` (`:1413`) | source-verified | requires `batch.spoiled`; writes off remaining book value and posts `LOT_DISPOSAL_COST_CENTS = 2,500`, once-keyed; removes the lot and frees the batch |
| Invariant | `assertValueAddedState` | source-verified | `shelfLifeDays` integer ≥1, days bounded, `spoiled` boolean; no separate shelf-life/lot cross-check |

## Trace

- **Public tool**: `dispose_expired_finished_good` (`tools/registry/value-added-processing.ts:326`),
  and the `advanceProcessingNight` engine pass behind the tick.
- **Night caller**: labour tick → `runNightDomainPasses` → `advanceProcessingNight(next, clock)`
  runs when the completed phase is `night` (owner-only and hired-labour paths both).
- **Engine mutation**: every expired live output lot is rounded down by
  60% (`valueCents * (1 - 0.6)`); the batch is flagged `spoiled`; `losses`/`inventory` ledger
  entry is posted for the haircut; two id-keyed notices are recorded.
- **Persisted state**: `inventory[].valueCents`, `extendedSystems.valueAdded.batches[].spoiled`,
  `state.notices`, `state.scheduled`, `state.ledger`.
- **Observation/alert**: spoilage and 7-day expiry alerts; deadline wall.
- **Ledger/NAV**: the write-down reduces the inventory asset and posts a matching loss, so NAV
  falls by the haircut; it does not mint or destroy cash.
- **Recovery**: `dispose_expired_finished_good` removes the spoiled lot and batch; the exit is
  blocked for a pledged lot and names `SALE_REQUIRES_LIEN_RELEASE`.

## Status

- **Outcome: fully functional (source-verified)**.
- Evidence class: `source-verified` only; runtime unprobed.
- Note: raw milk lots have no dated shelf life in this path; the 60-day clock applies to the
  finished `processed_cheese` lot.
- Note: `finishedGoodSaleGate` recomputes the same expiry rule with a literal `365`
  (`value-added-processing.ts:680`) instead of `DAYS_PER_CROP_YEAR`; both are 365 today (Low,
  not a behaviour difference).

