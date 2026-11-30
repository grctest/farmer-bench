# Stage 10 — Byproducts and manure

**Verdict: fully functional (source-verified).** Manure accumulates at 0.03 kg/head/day from persisted baseline and is distinct from bedding.

| Claim | Evidence | Source |
|---|---|---|
| Manure quantity persisted | source-verified | `animals.json:33` (0.03), `calibrated-livestock.ts`, `livestock-tick.ts` |
| Land application / sale | source-verified | `manure-application.ts`, `registry/manure.ts` |
| Setback/capacity rules | source-verified | `manureSetbackCheck`, storage capacities |
| Cross-boundary persistence | source-verified (source only) | tick writes inventory; no runtime probe |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 10 — Byproducts and manure** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
