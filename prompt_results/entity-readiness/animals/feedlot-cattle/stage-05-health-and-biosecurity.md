# Stage 5 — Health and biosecurity

**Verdict: fully functional (source-verified).** Treatment/withdrawal/disease/welfare live; vet fee settled; medicated animal blocked from carcass sale.

| Claim | Evidence | Source |
|---|---|---|
| Treatment + withdrawal gate | source-verified | `livestock-health.ts:35,66`, sale gate |
| `advanceHerdDisease` / `herdWelfare` | source-verified | `livestock-disease.ts`, `livestock-welfare.ts:88` |
| `callVetLivestock` fee settled | source-verified | `registry-livestock-husbandry.ts#callVetLivestock` |
| No hidden-withdrawal carcass route | source-verified | `livestockSaleGate` all outlets |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 5 — Health and biosecurity** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
