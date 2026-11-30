# Stage 5 — Health and biosecurity

**Verdict: mostly functional (source-verified); B-F2.** Treatment/withdrawal/disease/welfare live; natural HPAI absent.

| Claim | Evidence | Source |
|---|---|---|
| Treatment + withdrawal gate | source-verified | `livestock-health.ts:35,66`, sale gate |
| Disease progression / welfare | source-verified | `livestock-disease.ts`, `livestock-welfare.ts:88` |
| `callVetLivestock` fee settled | source-verified | `registry-livestock-husbandry.ts#callVetLivestock`, ledger |
| HPAI zone/indemnity | **partial** | `livestock-disease.ts:27,35-38`, `livestock-reportable.ts:134-137` (B-F2) |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 5 — Health and biosecurity** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Fully functional now: the natural poultry HPAI draw closes the former B-F2 gap. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
