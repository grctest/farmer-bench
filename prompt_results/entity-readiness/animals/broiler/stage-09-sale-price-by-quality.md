# Stage 9 — Sale and price by quality

**Verdict: fully functional (source-verified).** Sale is the value-realisation moment; grade and price are state-derived and caller overrides are rejected.

| Claim | Evidence | Source |
|---|---|---|
| `livestockSaleGate` / `cullClassForHerd` | source-verified | `livestock-sale-gate.ts:274-411`, `livestock-cohorts.ts:1387-1399` |
| Downgrade reduces price | source-verified | `grade-discounts.ts`, `livestock-processing.ts:738` |
| 130¢/lb graded, caller cannot override | source-verified | catalog + `markets.ts#spotQuoteForLot` |
| `live_sale_only` enforced | source-verified (source only) | no daily revenue units; proof B-F1 |

Withdrawal/disease blocks shipment; settlement posts cash once through the ledger. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 9 — Sale and price by quality** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
