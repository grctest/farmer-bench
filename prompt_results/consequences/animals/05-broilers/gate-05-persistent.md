# Gate 5 — Persistent

**Verdict: PASS (with F-04 caveat).** Health, weight, phase, litter, mortality,
disease, withdrawal, quarantine, disposal clock and movement history all survive tick,
phase and year boundaries because they are stored as absolute-day or tick ordinals and
read back from persisted state. `placeChicks` briefly inherits a stale
`daysSinceBirth` on an emptied herd (F-04).

## Trace tuple

| Field | Value |
|---|---|
| Public tool / action + schema | All broiler writers; reads via `get_herd_status`, `get_livestock_movements`, `get_observation` |
| Registration / availability predicate | n/a (persistence is a property of the live tick and state schema) |
| Handler | `advanceHerdForTick` / `finalizeHerdTick`, `advanceLayerProgramNight`, `advanceSpeciesChoresNight`, `advanceDisposalCompounding` |
| Engine mutation | `daysSinceBirth` incremented nightly (`Math.min(10_000, …+1)`), then re-derived from `PoultryBatchState` placement ordinals; `disease.daysRemaining` decremented; `withinHerdPrevalencePct` persisted; `treatments[].startedTick` + `withdrawalTicks`; `incident.severityPoints`; `disposalCompoundedMovementIds` high-water `HW-<herdId>-<ordinal>`; `movements` capped at 256 with the earliest purchase row retained |
| Scheduler / Night caller | `runNightDomainPasses`; `lifecycle-night.ts` → `advanceDisposalCompounding`; `advanceDiseaseControlZonesNight` |
| Persisted state | `HerdState.{healthPct, avgWeightKg, daysSinceBirth, conditionScore, disease, treatments, incident, speciesDetail, poultryCycle, movements, tickMortalityDebt, feedReserveKg, waterReserveL}`; `extendedSystems.{disposalCompoundedMovementIds, diseaseControlZones, processorSlotLedger}` |
| Observation / alert | `buildObservation` with `poultryNextActions`, `herdDetailView` (batches, litter, brooder, withdrawal) |
| Recovery action | `manage_livestock action=treat` / `movement` / `report_disease` read the same persisted clocks |
| Buyer / disposal gate | `livestockSaleGate` reads persisted `disease`, `treatments`, `movements`, `purchaseOnFile`, `clinicalSick` |
| Ledger / NAV settlement | All postings are in `state.ledger`, which is persisted; NAV derived on demand from state |
| Exact source symbol | `advanceLayerProgramNight` (age re-derivation block for broilers), `finalizeHerdTick` `nextDaysSinceBirth`, `advanceDisposalCompounding` (`HW-` high-water), `appendHerdMovement`/`HERD_MOVEMENT_CAP`/`HERD_MOVEMENT_PAGE` (`livestock-movements.ts`), `withdrawalTicksRemaining` (`livestock-health.ts`), `migrateRetiredHerdStamps` (`livestock-movements.ts`) |
| Evidence class | source-verified |

## Year-boundary evidence

- `dateFromOrdinal` and all age/interval math use absolute ordinals
  (`yearIndex * 365 + day`), so day 365 → day 1 rollover neither resets nor re-fires
  birth/molt/chore stamps.
- A withdrawal booked in year 1 with ticks remaining blocks sales in year 2 because
  `withdrawalTicksRemaining` compares `startedTick + withdrawalTicks` to the current
  tick, not to the crop day.
- A disposal clock keeps compounding across the rollover: `staleDisposalClock` and the
  `HW-` high-water key both use the absolute ordinal.
- `migrateRetiredHerdStamps` carries active quarantine and withdrawal stamps from a
  retired herd to its replacement on `buy_livestock`, so a new batch cannot inherit a
  clean slate while the old batch's holds are live.
- `resetColostrumForYear` clears only colostrum cover; no broiler state is reset.
- F-04: `placeChicks` writes `daysSinceBirth: Math.max(herd.daysSinceBirth ?? 0, 0)`,
  which keeps an emptied herd's last age (e.g. 63) until the following Night
  re-derives it from the new batch placement (`0`). The weighted `avgWeightKg` cutoff
  still blocks an immature sale, and `broilerPhaseForAge` would mis-read the phase for
  that one phase.
