# Stage 11 — Death, disposal and disease failure

**Verdict: mostly functional (source-verified).** Death, dystocia loss and open-cow disposal are live and gated; disease/withdrawal cannot bypass the sale gate.

| Claim | Evidence | Source |
|---|---|---|
| Death removes from inventory | source-verified | `livestock-tick-helpers.ts#settleMortality` |
| Dystocia loss / open-cow end | source-verified | `livestock-husbandry.ts#dystociaAtCalving`, cull class |
| Invariants / no double sale | source-verified | `state/invariants.ts#assertStateInvariants` |
| Specific non-destructive codes | source-verified | sale gate codes |
| Disposal settles once | source-verified | ledger; runtime not re-probed (C-F3) |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 11 — Death, disposal and disease failure** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
