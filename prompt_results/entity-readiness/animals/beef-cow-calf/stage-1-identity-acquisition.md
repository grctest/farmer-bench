# Stage 1 — Identity, catalog and acquisition

**Verdict: fully functional (source-verified).** `beef_cow_calf` is a distinct choice, acquired 6–40 head at 150,000¢/head with live caps.

| Claim | Evidence | Source |
|---|---|---|
| Catalog loads id | source-verified | `catalog/animals.ts#parseAnimalCatalog:17-46` |
| 6–40 cap enforced | source-verified | `registry-livestock-sales.ts:1316` (40), `:1333` (6), `buyLivestock:1430,1459` |
| Cash debit + inventory head count | source-verified | `buyLivestock` ledger/inventory writes |
| Provider-visible livestock domain | source-verified | registry entries |

`createLivestockSystem` is only the tick system; `buyLivestock` creates the herd. Out-of-range/unfunded purchase rejected. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity, catalog and acquisition** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `BREEDING_WINDOWS`, `thiConceptionPenalty`, `advanceHerdGestation`, `ROUTINE_PROCEDURES`, `cullQuoteForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
