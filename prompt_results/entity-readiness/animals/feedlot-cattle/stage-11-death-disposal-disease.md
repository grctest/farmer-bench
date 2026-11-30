# Stage 11 — Death, disposal and disease failure

**Verdict: mostly functional (source-verified).** Mortality/disease removal, invariant protection and specific rejection codes are live; no live-outlet bypass.

| Claim | Evidence | Source |
|---|---|---|
| Death removes from pen/inventory | source-verified | `livestock-tick-helpers.ts#settleMortality` |
| Invariants / no double sale | source-verified | `state/invariants.ts#assertStateInvariants` |
| No live-outlet bypass of carcass gate | source-verified | `livestockSaleGate` all outlets |
| Indemnity settles once | source-verified (source only) | ledger |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 11 — Death, disposal and disease failure** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
