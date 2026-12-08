# Gate 1 — Triggerable and reachable

Verdict: **Partial** (mechanics reachable; several paths unverified).

| Trace field | Value |
|---|---|
| Public tool/action & schema | `perform_species_chore` (`chore=collect_eggs`, `manage_litter`, `check_brooder`) via `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries`; `manage_poultry` via `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`; `manage_livestock` collect/sell. Schema not re-read in full. |
| Registration / availability predicate | `registerSpeciesDetail` opts a herd into the chore seam; `registerPoultryCycle` opts a layer herd into the lifecycle seam. Both reject a second registration. |
| Handler | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (:275); `src/farmbench/engine/poultry.ts#setIncubatorEggs` (:187), `#placeChicks` (:330), `#setLayerLightProgram` (:395), `#startForcedMolt` (:429). |
| Engine mutation | chore patch writes `speciesDetail` stamps + `tickPatch` (brooder temp, litter pct); egg chore deducts `productUnits` and creates an inventory lot. |
| Scheduler / Night caller | `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` (:928, returns early unless `clock.phase === 'night'`); `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` (:636). |
| Persisted state & invariants | `HerdState.productUnits`, `productUnitsByProductId.eggs`, `floorEgg*`, `speciesDetail.litterConditionPct/brooderTempC`, `inventory[]` egg lot, `woolLastShearYearIndex`-style stamps. Invariant owner: `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` (cited by lat, not re-read). |
| Observation / alert | `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` (:657); `src/farmbench/engine/poultry.ts#poultryAlerts` (:723), `#poultryNextActions` (:878). |
| Recovery | paid chores: feed/water restore, `manage_litter` (+20 litter), `check_brooder`, `collect_eggs`, thinning, treatment, molt. |
| Buyer / disposal | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (:405); egg lot sale via `sellLivestockProduct`. |
| Ledger / NAV | chore costs post `livestock` debit / `cash` credit via `postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`. |
| Exact symbols | `performSpeciesChore` (species-husbandry.ts:275), `advanceSpeciesChoresNight` (:928), `layerProductionFactor` (poultry.ts:507). |
| Evidence class | **source-verified** for the symbols above; hatch/molt reachability **not re-probed**. |

Notes: feed/water neglect is reached through the reserve allocator
`src/farmbench/engine/livestock-reserves.ts#allocateProportionalShares` (:513) and
`#conditionDrift` (:138) / `#hungerTierForShare` (:435) / `#thirstTierForShare` (:445);
the prompt cites `allocateSequentialShares`, which survives only as a deprecated
alias of the proportional allocator (`livestock-reserves.ts:546-548`, see findings
F04-03).
