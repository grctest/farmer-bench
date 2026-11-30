# Stage 10 — Byproducts and manure

**Verdict: fully functional (source-verified).** 1 kg/head/day accumulates; paddock rest keeps deposition distinct from a saleable manure store.

| Claim | Evidence | Source |
|---|---|---|
| Manure 1 kg/head/day | source-verified | `calibrated-livestock.ts`, `animals.json` |
| Accumulation via tick | source-verified | `livestock-tick.ts` |
| Land application / setbacks / capacity | source-verified | `manure-application.ts`, `registry/manure.ts` |
| Cross-boundary persistence | source-verified (source only) | tick writes inventory; no runtime probe |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 10 — Byproducts and manure** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `SPECIES_RATIONS`, `evaluateRation`, `observe-alerts.ts` copper domain alert, `BREEDING_WINDOWS`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
