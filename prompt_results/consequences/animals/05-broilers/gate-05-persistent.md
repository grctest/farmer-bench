# Gate 5 - Persistent

Health, weight, phase, litter, mortality, disease, withdrawal, quarantine and
disposal history must survive tick, phase and year boundaries.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Night tick; `manage_livestock`; `perform_species_chore`; `manage_poultry` |
| Registration/availability predicate | Broiler herd |
| Handler | `advanceHerdForTick`, `advanceSpeciesChoresNight`, `advanceLayerProgramNight`, `advanceDisposalCompounding` |
| Engine mutation | `daysSinceBirth` increments nightly; `avgWeightKg` grows; `disease.daysRemaining` decrements; treatments keep tick clocks; `poultryCycle.batches` phases advance; litter/health persist |
| Scheduler/Night caller | `createLivestockSystem`; `runNightDomainPasses` |
| Persisted state | All `HerdState` scalars, `poultryCycle`, `speciesDetail`, `movements`, `extendedSystems.disposalCompoundedMovementIds` |
| Observation/alert | `get_herd_status`, `poultryBatches` in herd detail, `HERD_PREVALENCE` |
| Recovery action | None needed for persistence itself |
| Buyer/disposal gate | Withdrawal/quarantine persist into every outlet |
| Ledger/NAV settlement | `computeNav` reads persisted herd `valueCents`; disposal debt persists on the ledger |
| Exact source symbol | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` (:1003-1006, :1757-1759); `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` (:869-895) |
| Evidence class | source-verified |

## Assessment

**Partial.** Herd health, weight, disease, treatments and disposal history persist.
Two persistence defects: (a) the brooder expiry removes only the `speciesDetail`
copy, so the top-level `brooderTempC` persists past its 7-day life and keeps
penalising the herd (M3); (b) broiler `daysSinceBirth` is written twice per night by
different authorities (tick `+1`, then `advanceLayerProgramNight` placement age),
and `placeChicks` can reset it to 0 for the whole herd (H1). Year rollover does not
reset any herd scalar.
