# Stage 2 — Housing and siting

**Verdict: fully functional (source-verified).** Range is the best siting (egg premium) and overcrowding/contamination the worst; caps and bedding are live state.

| Claim | Evidence | Source |
|---|---|---|
| 1,500 cap live | source-verified | `livestock-constants.ts#HERD_HOUSING_CAPS.layer:50`, `buyLivestock:1459` |
| 1.12 range premium | source-verified | `housing.ts#eggPremiumMultiplierFor` + registry sales |
| Density/capacity in tool availability | source-verified | housing tool entries (`registry/housing.ts:734-878`) |
| Stale bedding feeds health/welfare | source-verified | `care.ts#CARE_TASK_SPECS.bedding`, `species-husbandry.ts` litter guard |

Predation risk is a live factor (`predation.ts#predationRisk`). No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 2 — Housing and siting** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `poultry.ts#setIncubatorEggs/#advanceLayerProgramNight/#poultryFlockObservation`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
