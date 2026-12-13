# Stage 6 - Predation / pasture

Predation controls, dead-stock duties, pasture rotation with rest and residual limits, stocking density and mortality uplift are all live engine paths.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Predation actions | `manage_predation` (`register`, `install`, `risk`, `hygiene`, `dispose`, `status`) | `predationToolEntries` | Predation handler | Records controls, hygiene, disposed dead stock | `advancePredationNight` called by `runNightDomainPasses` | Control permits and decay | Risk and control rows | Costs / disposal | `src/farmbench/tools/registry/predation.ts:27`; `src/farmbench/engine/labor-system.ts:552` | source-verified |
| Guardian-dog effect | `perform_species_chore walk_guardian_dogs` | `speciesHusbandryToolEntries` | `performSpeciesChore` | `guardianWalkReduction` reduces risk while the walk stamp is fresh | - | Walk stamp | - | Fee | `src/farmbench/engine/species-husbandry.ts#guardianWalkReduction` | source-verified |
| Rotation | `manage_pasture` (`assign`, `status`, `cut`), grazing tools | `fieldWorkToolEntries`, `housing` registry | Handlers | `checkRotation` refuses re-entry before `PADDOCK_REST_DAYS_REQUIRED`; `grazePaddock` removes intake and flags residual below `RESIDUAL_MIN_CM`; paddocks rest/regrow nightly | Night regrowth | Paddock rest days and residual | Rotation reason names the remaining rest days | Forage / intake | `src/farmbench/engine/grazing.ts#checkRotation`, `#grazePaddock`, `#PADDOCK_REST_DAYS_REQUIRED`, `#RESIDUAL_MIN_CM`; `src/farmbench/tools/registry/housing.ts:707-914` | source-verified |
| Stocking density | Night / readout | - | `stockingDensityAuHa`, `overstockingMortalityUplift` | Density from animal units over hectares; uplift raises mortality | `livestock-tick` | AU per head by species | - | Mortality | `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `#overstockingMortalityUplift`; `src/farmbench/engine/livestock-tick.ts:1307-1323` | source-verified |
| Forage budget | `manage_forage` (`budget`, `status`) | `workOrderForageToolEntries` | Forage handler | Reads grazing reserve, hay/silage | - | - | Budget/status | - | `src/farmbench/tools/registry-work-order-forage.ts:38` | source-verified |

## Walk decision

- Control permits/decay, dead-stock duties, pasture recovery and live
  mortality/welfare effects: **present** (source-verified at the named
  symbols and Night callers).
- Fully functional: **yes**.
