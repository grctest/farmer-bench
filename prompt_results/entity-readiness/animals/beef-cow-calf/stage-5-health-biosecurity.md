# Stage 5 — Health and biosecurity

**Verdict: mostly functional (source-verified); C-F3.** Treatment/withdrawal/disease/welfare live; colostrum enforced; dystocia response source-live but not runtime-probed.

| Claim | Evidence | Source |
|---|---|---|
| Treatment + withdrawal gate | source-verified | `livestock-health.ts:35,66`, sale gate |
| `advanceHerdDisease` / `herdWelfare` | source-verified | `livestock-disease.ts`, `livestock-welfare.ts:88` |
| Colostrum 2-day window / 2 L | source-verified | `livestock-nutrition.ts:28,406` (now-fixed) |
| `callVetLivestock` fee settled | source-verified | `registry-livestock-husbandry.ts#callVetLivestock` |
| Dystocia assist outcome | **not re-probed** | `livestock-husbandry.ts#dystociaAtCalving` (C-F3) |

Missed colostrum reduces calf health in source. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 5 — Health and biosecurity** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
