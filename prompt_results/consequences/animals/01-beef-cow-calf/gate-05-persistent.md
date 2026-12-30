# Gate 5 — Persistent

## Verdict

**Partially functional.** Health, condition, disease, quarantine, treatments, movement history, breeding records, and disposal-compounding settlement keys survive ticks and year boundaries. The bounded care ring evicts disposal-clear history (F-02), and the per-animal withdrawal clock is one day late (F-08).

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_livestock` / `husbandry_task` / `schedule_health_programme` / `run_herd_diagnostic` / `buy_livestock` (optional `daysBred`) / `move_herd` / `sell` / `process_livestock`. |
| Registration / availability | Persistent mutations require a live herd and, for movement/sale, the gate; year-boundary operations continue through the same scheduler. |
| Handler | `recordCareTask`, `recordTreatment`, `vaccinateHerd`, `advanceHerdDisease`, `advanceHerdGestation`, `recordHerdBirth`, `giveColostrum`, `advanceHerdDetail`, `appendHerdMovement`, `migrateHerdHealthStamps`, `advanceDisposalCompounding`. |
| Engine mutation | Post-tick state preserves `healthPct`, `conditionScore`, `disease`, `quarantined`, `treatments`, `withdrawalTicks`, `vaccinations`, `colostrum`, `breeding`, `daysOpen`, `movements`, `genetics`, and `disposalCompoundedMovementIds`; `resetColostrumForYear` clears only `newborns`, `calvesFed`, and `calvesMissed` when `lastBirthYearIndex < clock.yearIndex`. |
| Scheduler / Night caller | Night tick maintains gestation and disease; `buildStartingState` seeds `H-001`; `advanceHerdIncidentsNight` and `advanceDisposalCompounding` run on every Night; the same systems run across year-index changes. |
| Persisted state | The persisted object is the authority: `HerdState.care.recentTasks` is capped at 20 (`MAX_CARE_TASK_RECORDS`), `movements` is capped at 256, movement rows carry year/day and optional animal ids, and `extendedSystems.disposalCompoundedMovementIds` carries the bounded once-key ring plus one per-herd high-water key. |
| Observation / alert | `get_herd_status`, `get_herd_health_status`, `buildObservation`, `disposalCompoundingPreview`, disease/quarantine fields, and movement reports read the persisted fields, not a caller label. |
| Recovery action | Year rollover does not heal adults: treatment withdrawals persist by tick, disease persists until expiry/vet, and `resetColostrumForYear` only clears the newborn window. The missing recovery is F-02 disposal durability. |
| Buyer / disposal gate | `livestockSaleGate` and `saleGateForHerd` use the persisted treatment/quarantine/clinical state; `staleDisposalClock` uses persisted death movements; `migrateHerdHealthStamps` transports active stamps across ownership. |
| Ledger / NAV settlement | `disposalCompoundedMovementIds` plus ledger once keys prevent duplicate disposal charges in the ordinary case; `settleHerdBookValue`, `removeHeadAndValue`, `postLedgerEntry`, and `computeNav` use persisted state and never reset at year rollover. |
| Exact source symbols | `src/farmbench/engine/care.ts#MAX_CARE_TASK_RECORDS`, `#recordCareTask`, `#pairedDisposalClear`; `src/farmbench/engine/livestock-husbandry.ts#staleDisposalClock`, `#advanceDisposalCompounding`; `src/farmbench/engine/livestock-nutrition.ts#resetColostrumForYear`; `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`; `src/farmbench/engine/livestock-movements.ts#migrateHerdHealthStamps`; `src/farmbench/engine/livestock-cohorts.ts#checkAnimalSaleAllowed`. |
| Evidence class | `source-verified`; no runtime probe. |

## Year-boundary checks (source-derived)

- `resetColostrumForYear` leaves `reserveL`, `lastBirthYearIndex`, and `lastBirthDay` in place and clears only the newborn counters; it does not touch adult health, condition, disease, withdrawal, breeding, or movement history.
- `advanceHerdGestation` carries a bred female's `daysBred` across the year boundary and uses absolute-year period semantics for scheduled rows; no `advanceHerdForTick` path resets condition or health at day 1.
- `recordCareTask` **does** evict after 20 total tasks (not at year boundary), which is why F-02 is a cross-year durability defect: a disposed death can be resurrected after later care activity.
- `checkAnimalSaleAllowed` uses `(withdrawalUntilYearIndex * 1460) + (withdrawalUntilDay * 4)` whereas the live tick mapping is `year*1460 + (day-1)*4 + phase`; a treatment that ends at a day boundary remains blocked for up to one extra day (F-08).
- `migrateHerdHealthStamps` transfers outstanding treatment ticks, disease, quarantine, evasion markers, and material-vector markers, so an ownership transfer cannot clear withdrawal or disease truth.
- `disposalCompoundedMovementIds` uses absolute clock ordinals and a per-herd `HW-` high-water key; it survives year rollover, but the *clearance* proof does not (F-02).
