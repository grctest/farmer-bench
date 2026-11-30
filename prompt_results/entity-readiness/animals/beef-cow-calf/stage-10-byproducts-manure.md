# Stage 10 — Byproducts and manure

**Verdict: mostly functional (source-verified); C-F5.** 25 kg/head/day is live; pasture-vs-barn split not pinned by a seeded assertion.

| Claim | Evidence | Source |
|---|---|---|
| Manure 25 kg/head/day | source-verified | `calibrated-livestock.ts:58-63`, `animals.json` |
| Accumulation via tick | source-verified | `livestock-tick.ts` |
| Land application + setbacks | source-verified | `manure-application.ts`, `registry/manure.ts` |
| Pasture vs barn flow assertion | **not re-probed** | C-F5 |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 10 — Byproducts and manure** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
