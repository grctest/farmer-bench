# Stage 10 — Byproducts and manure

**Verdict: fully functional (source-verified).** 20 kg/head/day accumulates and is handled by confinement/open-lot facilities with setbacks.

| Claim | Evidence | Source |
|---|---|---|
| Manure 20 kg/head/day | source-verified | `calibrated-livestock.ts`, `animals.json` |
| Facility-specific handling | source-verified | is_cfo/manure profile paths |
| Setback/capacity at land application | source-verified | `manure-application.ts`, `registry/manure.ts` |
| Cross-boundary persistence | source-verified (source only) | tick writes inventory; no runtime probe |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 10 — Byproducts and manure** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
