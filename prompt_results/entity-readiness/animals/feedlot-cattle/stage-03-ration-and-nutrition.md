# Stage 3 — Ration and nutrition

**Verdict: fully functional (source-verified).** Cattle-grain+hay required, silage substitute, 40 L water, switch penalty and grass-only grade hit are live.

| Claim | Evidence | Source |
|---|---|---|
| `SPECIES_RATIONS.feedlot` | source-verified | `livestock-ration.ts:73-77` |
| `evaluateRation` / switch penalty | source-verified | `livestock-ration.ts:194,380` |
| Heat/water intake | source-verified | `livestock-ration.ts:783-842`, `livestock-tick.ts:236` |
| Grass-only → lower grade | source-verified (now-fixed) | `livestock-processing.ts#beefCarcassGrade:229-239` caps incomplete ration at `standard` |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 3 — Ration and nutrition** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: FF-F3 has no dedicated mud/cold-pen gain authority (`COLD_WEAR_MULTIPLIER` is machinery-only). Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
