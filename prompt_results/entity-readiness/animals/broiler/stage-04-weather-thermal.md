# Stage 4 — Weather and thermal conditions

**Verdict: fully functional (source-verified).** Heat reaches intake, gain, mortality and final carcass weight; observation warns of heat.

| Claim | Evidence | Source |
|---|---|---|
| `weatherForRunDay` → `runWx` | source-verified | `livestock.ts:377,496` |
| `heatIntakeFactor` consumed at tick | source-verified | `livestock-tick.ts:236-239` |
| Heat alert + enabling tool | source-verified | `observe-alerts.ts:1784-1788` |
| Thermal stress → sale weight | source-verified | weight/condition state consumed by `livestockSaleGate` |

Broilers are heat-sensitive in source (`heatIntakeFactor` slides from 32 °C to 0.7 at 38 °C, `livestock-ration.ts:787-815`). No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 4 — Weather and thermal conditions** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `livestock-ration.ts#BROILER_PHASES/#evaluateRation`, `poultry.ts#setIncubatorEggs/#placeChicks`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
