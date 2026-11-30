# Stage 8 — Products and quality grading

**Verdict: mostly functional (source-verified); B-F1.** Meat-chicken/manure products, state-derived grade, no daily NAV accrual — all source-live; the seed proof is missing.

| Claim | Evidence | Source |
|---|---|---|
| No daily revenue units | source-verified | `animals.json:33` (`daily_product_units_per_head: 0`), `livestock-depth.ts:428-463`, `observe-alerts.ts:2166` |
| Live weight → carcass/lb at sale | source-verified | `livestock-processing.ts#processorDeliveryAcceptance:738` |
| Grade from persisted weight/health | source-verified | `livestock-processing.ts`, caller labels ignored |
| Every outlet same gate | source-verified | `livestockSaleGate`, `markets.ts#spotQuoteForLot` |

No seeded assertion pins "cash changes only at sale" (B-F1). No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 8 — Products and quality grading** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
