# Gate 1 — Triggerable and reachable (broilers)

Every density, litter, water, ration-phase, heat and disease omission can be produced through public tools or Night systems, not by calling a helper directly.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `buy_livestock species=broiler head=300..2500`; `manage_poultry action=set_eggs/place`; `perform_species_chore` brooder/litter/pickup; `manage_livestock feed/water/treat/process` | `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`, `src/farmbench/tools/registry/species-husbandry.ts` |
| Registration/availability predicate | Tools registered in `TOOL_REGISTRY` with availability gating; species detail requires `registerSpeciesDetail` opt-in | `src/farmbench/engine/species-husbandry.ts#registerSpeciesCycle`, `#registerSpeciesDetail` |
| Handler | Handlers resolve generated herd/batch ids, stamp care tasks, book hatchery eggs, place chicks under housing cap | `src/farmbench/engine/poultry.ts#registerPoultryCycle`, `#setIncubatorEggs`, `#placeChicks` |
| Engine mutation | Phase from persisted age; ration completeness; bunk/water sizing factors computed from state | `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES`, `#broilerPhaseForAge`, `#evaluateRation`, `#assessBunkSpace`, `#sizeWater` |
| Scheduler/Night caller | Night advances hatchery, litter decay, discipline, disease, mortality on the labor close | `src/farmbench/engine/poultry.ts#advanceHatcheryNight`, `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| Persisted state | `HerdState`, `SpeciesDetailState.litterConditionPct`, `PoultryBatchState` ids and head | `src/farmbench/engine/state/herd-state.ts#HerdState`, `#PoultryBatchState` |
| Observation/alert | Due-work, hatch and heat alerts name batch ids and enabling tools | `src/farmbench/engine/poultry.ts#poultryAlerts`, `#poultryNextActions`, `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` |
| Recovery action | Thin via depopulate/cull, restore water, correct ration, litter chore, heat mitigation, treat, pickup, dispose | `src/farmbench/engine/predation.ts#chooseDisposalMethod`, `#DISPOSAL_METHODS` |
| Buyer/disposal gate | Immature, sick, withdrawn or over-capacity loads refused before any payout | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#BROILER_MIN_MARKET_DAYS` |
| Ledger/NAV settlement | All paid actions post balanced entries into the single NAV path | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: **Fully functional**

Evidence class: **source-verified**.
