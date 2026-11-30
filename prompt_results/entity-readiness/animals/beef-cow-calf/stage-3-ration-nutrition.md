# Stage 3 — Ration and nutrition

**Verdict: fully functional (source-verified).** Hay + mineral-mix required; silage/grain substitutes; 50 L water and switch penalty live; thin cow fails breeding BCS gate.

| Claim | Evidence | Source |
|---|---|---|
| `SPECIES_RATIONS.beef_cow_calf` | source-verified | `livestock-ration.ts:68-72` |
| `evaluateRation` / switch penalty | source-verified | `livestock-ration.ts:194,380`, `livestock-husbandry.ts:290,372` |
| Heat/water intake | source-verified | `livestock-ration.ts:783-842`, `livestock-tick.ts:236` |
| Intake → condition/milk | source-verified | `livestock-tick.ts`, `livestock-detail-tick.ts` |
| BCS breeding gate | source-verified | `livestock-breeding.ts#breedingReady:43-55` (BCS 2.5) |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 3 — Ration and nutrition** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
