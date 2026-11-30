# Stage 11 — Death, disposal and disease failure

**Verdict: mostly functional (source-verified); B-F2.** Routine mortality and depopulation are live; natural HPAI absent; withdrawn/diseased batch cannot bypass the processing gate.

| Claim | Evidence | Source |
|---|---|---|
| Mortality removes birds | source-verified | `livestock-tick-helpers.ts#settleMortality` |
| Depopulation / zone / indemnity | **partial** | operator-only HPAI (B-F2) |
| No double sale / dead bird sale | source-verified | `state/invariants.ts#assertStateInvariants`, sale gate |
| No live-outlet bypass | source-verified | `livestockSaleGate` applied at all outlets |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 11 — Death, disposal and disease failure** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
