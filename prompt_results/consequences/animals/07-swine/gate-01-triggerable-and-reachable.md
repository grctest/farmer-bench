# Gate 1 — Triggerable and reachable (swine)

The omission or overload can be produced through public tools and systems, not only by calling a helper directly.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `buy_livestock species=swine` (alias `swine_finish`/`pig`/`hog`); feed/water/ration; `manage_livestock`; `manage_predation`; cull/process/sell | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/livestock/registry-livestock.ts` |
| Registration/availability predicate | Buy caps enforced (100 head, 8 sows); species aliases normalized, never minted | `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`, `src/farmbench/catalog/animals.ts#parseAnimalCatalog` |
| Handler | Handlers resolve persisted herd ids, stamp care tasks and ration switches, book processor slots | `src/farmbench/engine/care.ts#recordCareTask`, `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty` |
| Engine mutation | Bunk space, ration completeness, water sizing, feed-hazard and heat factors computed from state | `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `#evaluateRation`, `#BUNK_CM_PER_HEAD`, `#assessBunkSpace`, `#sizeWater`, `#assessFeedHazard`, `#heatIntakeFactor`, `#heatFactorForHerd` |
| Scheduler/Night caller | Night advances gestation, disease, mortality, manure and predation on the close | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` |
| Persisted state | `HerdState` head/sows, health, care ages, ration stamps, manure debt, disease, withdrawal | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation/alert | Due feed/water, pen-cleaning, ration-gap, disease and quarantine alerts name ids and tools | `src/farmbench/engine/care.ts#careStatus`, `src/farmbench/engine/livestock-ration.ts#herdRationStatus` |
| Recovery action | Thin, repair feed/water, correct ration, vet, cleanup, cull, depopulate, dispose | `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#checkBarnHygiene` |
| Buyer/disposal gate | Sick, withdrawn, quarantined, deadstock or out-of-condition pigs refused or downgraded at every outlet | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` |
| Ledger/NAV settlement | All paid actions post balanced entries into the single NAV path | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
