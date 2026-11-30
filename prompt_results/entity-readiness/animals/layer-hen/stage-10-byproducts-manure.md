# Stage 10 — Byproducts and manure

**Verdict: fully functional (source-verified).** Manure accumulates at the tick from persisted species baseline and is distinct from bedding.

| Claim | Evidence | Source |
|---|---|---|
| Manure quantity persisted | source-verified | `calibrated-livestock.ts` layer 0.025 kg/head/day; `livestock-tick.ts#advanceHerdForTick` |
| Land application / sale | source-verified | `manure-application.ts`, `registry/manure.ts` |
| Setback/capacity rules | source-verified | `manureSetbackCheck`, storage capacity (`lat.md/environmental-systems.md:21`) |
| Cross-boundary persistence | source-verified (source only) | tick writes inventory; no runtime probe |

Stale bedding is a separate welfare state (`care.ts`), not saleable manure. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 10 — Byproducts and manure** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `poultry.ts#setIncubatorEggs/#advanceLayerProgramNight/#poultryFlockObservation`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
