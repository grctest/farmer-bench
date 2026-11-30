# Stage 7 — Daily management chores

**Verdict: fully functional (source-verified).** Layer chores run through the species-chore seam with a claim-once guard, bound to worker capacity.

| Claim | Evidence | Source |
|---|---|---|
| Layer-relevant chores | source-verified | `species-husbandry.ts#SPECIES_CHORES.collect_eggs:115`, `care.ts#feed/water/bedding/deworm` |
| Scheduler/Night caller | source-verified | `perform_species_chore`, Night labour drivers (`labor-system.ts`) |
| Claim-once guard | source-verified | `species-husbandry.ts:65,233` (lastEggCollectDay) |
| Capacity binding / contractor fallback | source-verified | `labor-system.ts`, `machinery-labor.md` |

A blocked chore leaves an observable due state rather than silently applying the benefit. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 7 — Daily management chores** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `poultry.ts#setIncubatorEggs/#advanceLayerProgramNight/#poultryFlockObservation`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
