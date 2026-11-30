# Gate 1 — Triggerable and reachable (sheep)

Every grazing, mineral, parasite, foot, predation, disease, wool and overstocking omission can be produced through public tools or Night systems, not by calling a helper directly.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `buy_livestock species=sheep`; `graze_paddock`; `perform_species_chore hoof_check/parasite_check`; mineral feed; `manage_predation`; `shear_wool` | `src/farmbench/tools/registry/housing.ts` (`graze_paddock`), `src/farmbench/tools/registry/predation.ts` (`manage_predation`), `src/farmbench/tools/registry/species-husbandry.ts` |
| Registration/availability predicate | Species detail opt-in gates hoof/parasite chores; predation opt-in gates controls/guardians/hygiene | `src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail`, `src/farmbench/engine/predation.ts#registerPredation` |
| Handler | Handlers stamp care tasks, dose stamps, paddock rest and shear year on persisted seams | `src/farmbench/engine/care.ts#recordCareTask`, `src/farmbench/engine/grazing.ts#grazePaddock`, `#restPaddockGrowth` |
| Engine mutation | Copper risk assessed dry-run before exposure; mineral tick doses and derives deficiencies | `src/farmbench/tools/registry/w3-read-tools.ts` (`assess_copper_risk`), `src/farmbench/engine/livestock-nutrition.ts#applyMineralTick`, `#supplementMinerals`, `#deriveMineralDeficiencies` |
| Scheduler/Night caller | Night advances grazing decay, chores, disease, predation and gestation on the close | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`, `src/farmbench/engine/predation.ts#advancePredationNight` |
| Persisted state | `HerdState` head/health, care ages, copper stamps, paddock rest, `woolLastShearYearIndex` | `src/farmbench/engine/state/herd-state.ts#HerdState`, `#SpeciesDetailState` |
| Observation/alert | Due-work, copper-risk, rotation and predation alerts name ids and enabling tools | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts`, `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts` |
| Recovery action | Rest paddocks, run hoof/parasite checks, switch to `sheep-mineral`, treat, cull, shear, dispose | `src/farmbench/engine/grazing.ts#checkRotation`, `src/farmbench/engine/predation.ts#chooseDisposalMethod` |
| Buyer/disposal gate | Sick, copper-withdrawn, quarantined or out-of-condition stock refused or downgraded at every outlet | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#livestockSaleEnablingTool` |
| Ledger/NAV settlement | All paid actions post balanced entries into the single NAV path | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
