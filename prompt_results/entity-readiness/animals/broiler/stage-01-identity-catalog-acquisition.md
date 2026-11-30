# Stage 1 — Identity, catalog and acquisition

**Verdict: fully functional (source-verified).** `broiler` is distinct from `layer` and batch caps are enforced by live callers.

| Claim | Evidence | Source |
|---|---|---|
| Catalog loads `broiler` | source-verified | `catalog/animals.ts#parseAnimalCatalog:17-46` |
| 300–2,500 batch | source-verified | `registry-livestock-sales.ts:1316` (cap), `:1333` (min), `buyLivestock:1430,1459` |
| 400¢/head debit + inventory | source-verified | `buyLivestock` ledger/inventory writes |
| Provider-visible livestock tool | source-verified | livestock domain registry entries |

`createLivestockSystem` is only the tick system; `buyLivestock` instantiates the herd. Out-of-range/unfunded placement is rejected without minting birds. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity, catalog and acquisition** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
