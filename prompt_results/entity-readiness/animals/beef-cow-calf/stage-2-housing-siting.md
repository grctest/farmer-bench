# Stage 2 — Housing and siting

**Verdict: fully functional (source-verified).** Pasture/hay-barn capacity and grazing rotation are live state; THI heat is disclosed via weather tools.

| Claim | Evidence | Source |
|---|---|---|
| `HERD_HOUSING_CAPS.beef_cow_calf = 40` | source-verified | `livestock-constants.ts:52`, `buyLivestock:1459` |
| Grazing rotation live | source-verified | `grazing.ts`, `registry/housing.ts:789,813,854` |
| Overgrazing cuts forage → condition | source-verified | `grazePaddock` residual/ceiling (`:264-267`), tick intake |
| THI/heat disclosure | source-verified | `weatherForRunDay`, `observe-alerts.ts:1784-1788` |

No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 2 — Housing and siting** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
