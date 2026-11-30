# Stage 11 — Death, disposal and disease failure

**Verdict: mostly functional (source-verified); L-F1.** Normal mortality and depopulation are live; natural HPAI is not.

| Claim | Evidence | Source |
|---|---|---|
| Mortality removes birds | source-verified | `livestock-tick-helpers.ts#settleMortality` |
| HPAI depopulation / zone / indemnity | **partial** | `livestock-reportable.ts:229-240`, `depopulateFollowup` — operator report only (L-F1) |
| Invariants prevent double sale | source-verified | `state/invariants.ts#assertStateInvariants`, sale gate |
| Specific rejection codes | source-verified | `UNKNOWN_HERD`, `ALREADY_CONTAINED`, withdrawal/disease gate codes |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 11 — Death, disposal and disease failure** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `poultry.ts#setIncubatorEggs/#advanceLayerProgramNight/#poultryFlockObservation`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. Fully functional now: HPAI depopulation derives from the live draw or report; no natural-draw gap remains. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
