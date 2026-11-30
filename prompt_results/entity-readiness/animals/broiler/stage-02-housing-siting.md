# Stage 2 — Housing and siting

**Verdict: fully functional (source-verified).** Brooder→pen space, housing caps and predation risk are live; broilers earn no range egg premium (no drift found).

| Claim | Evidence | Source |
|---|---|---|
| `HERD_HOUSING_CAPS.broiler = 2500` live | source-verified | `livestock-constants.ts:51`, `buyLivestock:1459` |
| Brooder/pen capacity in tools | source-verified | `registry/housing.ts` + `get_herd_guide:738-748` |
| Bedding/litter tracked, stale feeds penalty | source-verified | `species-husbandry.ts#SPECIES_CHORES.manage_litter:108` |
| Predation risk | source-verified | `predation.ts#predationRisk` |

No broiler housing advertises an egg premium (correct). No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 2 — Housing and siting** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
