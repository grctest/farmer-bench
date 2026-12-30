# Gate 7 — Recoverable at real cost

Verdict: **Pass with caveats** (source-verified).

Feed/water, chores, collection, thinning, treatment, standstill and depopulation are reachable, bounded and charged once.

| Trace element | Current source |
|---|---|
| Public tools / actions and schema | `manage_livestock action=feed`/`water`/`treat`/`depopulate`/`movement`; `perform_species_chore`; `manage_poultry action=light`/`molt`; `run_herd_diagnostic`; `quarantine_herd`. |
| Registration / availability predicate | Livestock domain present; `speciesDetail` for chores; `poultryCycle` for molting. |
| Handler | `feedLivestock`, `waterLivestock`, `performSpeciesChore`, `setLayerLightProgram`, `startForcedMolt`, `recordTreatment`, `orderStandstill`, `depopulationPlan`. |
| Engine mutation | Restored reserves change `feedSufficiency`/`waterSufficiency`; treatment writes `treatments[]` with `withdrawalTicks`; `depopulationPlan` calls `removeHeadAndValue` (integer head, ledger write-off); `startForcedMolt` stamps `moltYearIndex/Day`. |
| Scheduler / Night caller | `advanceLayerProgramNight` clears molt at `MOLT_RECOVERY_DAYS 45` and adds +4 shell; `advanceSpeciesChoresNight` reverses litter below 40 only when `manage_litter` is performed; `advanceHerdForTick` recovers health +0.25/tick when not starved. |
| Persisted state | `feedReserveKg`, `waterReserveL`, `healthPct`, `treatments`, `death`/`movement` rows, `molt*`, `disease`. |
| Observation / alert | Prior alerts resolve when the state is fixed: `speciesChoreAlerts` due rows disappear, `reserve:feed` clears once cover > 3 days, `poultry:shell` clears above 80, `poultry:molt` clears after recovery. |
| Recovery action | Feed/water (cost from catalog feed value), chores (900/1 400/700 c), `manage_poultry action=molt` (`MOLT_COST_CENTS 2500`), treatment + vet fee, depopulation indemnity. |
| Buyer / disposal gate | Recovery does not bypass gates; a withdrawal tick still blocks the sale until it lapses. |
| Ledger / NAV settlement | Every paid step posts `postLedgerEntry`; `livestockWriteOffEntries` handles depopulation; `computeNav` reads persisted value. |

## Once-only guards

- Chore repeat within the same day+phase returns `PRECONDITION_FAILED`; the `collect_eggs` guard is day-scoped.
- `startForcedMolt` returns `ALREADY_MOLTING` and `BATCH_REQUIRED` rather than charging twice.
- `depopulationPlan` requires an active reportable standstill and a positive `headCount` or `all: true`; `manage_livestock action=depopulate` refuses a bare call.
- `dispose_contaminated_eggs` and `disposeRefusedLot` are once-keyed (`contaminated-egg-disposal:${lotId}` / `refused-lot-disposal:${lotId}`).
- Treatment: `withdrawalTicksRemaining` blocks the sale; re-treatment extends the clock rather than re-crediting health.

## Caveats

- `collect_eggs` cannot fully clear a large floor-egg pool in one call (4 dozen max at 60 head), so repeated paid collections are required.
- The chore path creates a lot without the inventory ledger entry (F-02), so the "paid recovery" books a lot whose asset value is not mirrored in the journal.
- No egg-specific fire/spill recovery exists beyond the generic `clean_incident` seam.

Evidence class: source-verified.
