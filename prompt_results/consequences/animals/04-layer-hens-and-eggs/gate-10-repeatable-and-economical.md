# Gate 10 — Repeatable and economical (layer hens and eggs)

A second lay cycle or year reaches terminal state without harness faults, guard paths fail safely, and technical support is reported separately from economic viability.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `manage_poultry action=register/set_eggs/place/light/molt/status` and `perform_species_chore` on the same flock at a later clock year; `set_eggs` accepts `eggs` up to `incubatorCapacityEggs * MAX_POULTRY_BATCHES`. | `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`; `src/farmbench/engine/poultry.ts#setIncubatorEggs`, `#MAX_POULTRY_BATCHES` |
| Registration/availability predicate | `setIncubatorEggs` rejects non-finite/under-1 eggs, over-capacity egg counts and full batch lists; `placeChicks` rejects a non-`rearing` batch, an already-placed batch and over-capacity housing. | `src/farmbench/engine/poultry.ts#setIncubatorEggs`, `#placeChicks`; `src/farmbench/engine/housing.ts#checkHousingCapacity`, `#HOUSING_FULL` |
| Handler | `advanceHatcheryNight` resolves incubation with a seeded fertility × contamination draw; `advanceLayerProgramNight` moves pullets to lay and clears molt only after recovery. | `src/farmbench/engine/poultry.ts#advanceHatcheryNight`, `#advanceLayerProgramNight`, `#HATCH_FERTILITY_RATE` |
| Engine mutation | A placed layer cohort starts `shellQualityPct: 96`; a molt costs `2,500c` and drops shell to a floor of 60; `layerProductionFactor` caps birds at live head so extra batch rows cannot manufacture eggs. | `src/farmbench/engine/poultry.ts#placeChicks`, `#startForcedMolt`, `#layerProductionFactor` |
| Scheduler/Night caller | `createLaborSystem` runs hatchery, layer program and species chores every Night; no phase-specific reset drops a second-year batch. | `src/farmbench/engine/labor-system.ts#createLaborSystem`; `src/farmbench/engine/poultry.ts#advanceHatcheryNight` |
| Persisted state | `moltCount`, batch ids `BATCH-<herdId>-<year>-<day>-<n>`, `setYearIndex`/`Day`, `placementYearIndex`/`Day` keep multiple cycles distinct across years. | `src/farmbench/engine/state/herd-state.ts#PoultryBatchState`; `src/farmbench/engine/poultry.ts#registerPoultryCycle` |
| Observation/alert | `poultryAlerts` emits hatch-due and placement-needed alerts; `poultryNextActions` merges collect/sell prompts; `poultryFlockObservation` publishes `daysToMolt` and `moltRecoveryRemaining`. | `src/farmbench/engine/poultry.ts#poultryAlerts`, `#poultryNextActions`, `#poultryFlockObservation`; `src/farmbench/engine/observe.ts#observationPoultryNextActions` |
| Recovery action | A failed placement or hatch is retried only after the state advances; money is charged once per egg set and once per molt; no free re-registration is possible. | `src/farmbench/engine/poultry.ts#setIncubatorEggs`, `#startForcedMolt`, `#registerPoultryCycle` |
| Buyer/disposal gate | A repeat sale uses the same `sellLivestockProduct` gate and the same shell/housing/withdrawal truth; a second-year lot cannot be relabelled as premium by `eggPremium`. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `#eggShellQualityMultiplier`, `#eggHousingPremiumMultiplier` |
| Ledger/NAV settlement | `postLedgerEntry` guards closed periods and duplicates; `scoreFarmRun` recomputes NAV from persisted state; no support-cost assumption is treated as economic viability. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#forcedLiquidationNav` |

MISSING — no second-year grade recovery path exists apart from molt; with no time-based egg decay the "second lay year cannot launder a refused lot" assertion is vacuously true rather than demonstrated. Profitability of any seed remains unverified.

Verdict: Partially functional
Evidence class: source-verified
