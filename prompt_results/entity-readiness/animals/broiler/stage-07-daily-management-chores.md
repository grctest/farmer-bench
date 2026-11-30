# Stage 7 — Daily management chores

**Verdict: mostly functional (source-verified); B-F4/B-F6.** Brooder/litter chores and generic feed/water are live; no mortality-pickup id and no hard water gate.

| Claim | Evidence | Source |
|---|---|---|
| `SPECIES_CHORES.check_brooder/manage_litter` live | source-verified | `species-husbandry.ts:101-115`, claim-once `:56-62` |
| `CARE_TASK_SPECS` feed/water/bedding | source-verified | `care.ts:54-135` |
| Scheduler/Night + capacity binding | source-verified | `perform_species_chore`, `labor-system.ts` |
| No `mortality_pickup` id | **gap** | B-F4 |
| Water outage only lowers intake | **gap** | B-F6 (`livestock-ration.ts:842`) |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 7 — Daily management chores** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Fully functional now: `mortality_pickup` is a live once-per-day species chore (B-F4 resolved). Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
