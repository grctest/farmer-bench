# Gate 5 - Persistent

Prompt `07-swine` | Evidence: **source-verified** | No runtime probe | Horizon 730 for this gate.

## Trace tuple

- **Public tool/action**: any state write before day 365, then a read (`get_herd_status`,
  `manage_livestock inspect`) or a sale after rollover.
- **Schema**: see gate 1.
- **Availability**: livestock domain.
- **Handler/engine**: `clock.ts#advancePhase` / `clockOrdinal` (`yearIndex*365 + day`),
  `care.ts#clockOrdinal`, `livestock-health.ts#withdrawalTicksRemaining`,
  `livestock-movements.ts#appendHerdMovement` (256-record cap keeping the earliest purchase row),
  `livestock-value.ts#removeHeadAndValue` (re-apportions detail rows).
- **Scheduler/Night caller**: clock system advances the year at day 365; livestock and finance
  ticks read the ordinal.
- **Persisted state**: `HerdState.care.lastFed*/lastWater*/lastBedding*/lastVet*`,
  `feedLot.lastRationChange*`, `disease` (pathogen, severity, daysRemaining, quarantined,
  withinHerdPrevalencePct, controlZoneMiles, standstillRadiusMiles),
  `treatments[].startedTick/withdrawalTicks`, `quarantineUntilDay`,
  `materialVectorEpisodeIds`, `manureKg`, `tickMortalityDebt`, `sowHead`, `breeding`,
  `lastFarrowing*`, `movements[]` with certificate ids, and inventory lot `grade` /
  `processingQuality`; `extendedSystems.processorSlotLedger`, `manureOverflowMarks`,
  `disposalCompoundedMovementIds`, `herdIdHighWater`; the ledger itself.
- **Observation**: all the same readouts after rollover; no year-scoped reset of these fields.
- **Recovery action**: unchanged tools; quarantine/withdrawal lapse by tick, disease clears by
  daysRemaining or vet.
- **Buyer/disposal gate**: sale gate reads absolute ticks/ordinals, not day-of-year.
- **Ledger/NAV settlement**: ledger is year-independent; NAV reads lot and herd book values.

## Gate verdict

**PASS with caveats.** No silent reset was found: care ages, ration stamps, disease,
quarantine (`quarantineUntilDay` is an absolute ordinal), withdrawal (`startedTick +
withdrawalTicks`), manure mass, mortality debt, carcass grade on lots and movement history are
all plain persisted fields compared against absolute clocks. `assertLivestock` and the manure
invariants re-validate them on read.

Caveats (source-verified):
- `processorDeliveryUsage`/`processorSlotLedger` are keyed by `yearIndex-day` (or
  `processor:year-day`) and never pruned, so they grow for the life of the run; they are history,
  not a reset, but they are unbounded state.
- A herd id is never reused (`herdIdHighWater`), so a replacement herd cannot inherit the old id;
  health stamps carry only through the explicit `replacesHerdId` migration
  (`registry-livestock-sales.ts#migrateRetiredHerdStamps`). Buying a replacement **without**
  naming the retired herd does not carry disease/withdrawal - purchase appends a fresh herd and
  the old one is not consulted (the laundering path is recorded in gate 8).
- `sowHead` also persists forever and is never reduced when head leaves (SW-08).
