# Stage 3 — Ration and nutrition

**Verdict: mostly functional (source-verified); B-F3.** Phase rations, 7-day switch penalty and heat intake are consumed at the tick; the only gap is planning-doc boundary drift.

| Claim | Evidence | Source |
|---|---|---|
| `SPECIES_RATIONS.broiler` required phases | source-verified | `livestock-ration.ts:63-67` |
| `BROILER_PHASES` 21/42 authoritative | source-verified | `livestock-ration.ts:112-127` (`:104-110` marks 0–14/28/63 stale) |
| Switch penalty 7 days | source-verified | `livestock-ration.ts:374,380`, `livestock-husbandry.ts:372` |
| Heat/water intake | source-verified | `livestock-ration.ts:783-842`, `livestock-tick.ts:236` |

Wrong-phase feed scores incomplete and triggers the switch penalty. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 3 — Ration and nutrition** is **mostly functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. Mostly functional: B-F3 is planning-prose phase drift (engine 21/42 is authoritative) and B-F6 leaves water outage as an intake factor only. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
