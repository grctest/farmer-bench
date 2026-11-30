# Stage 1 — Identity, catalog and acquisition

**Verdict: mostly functional (source-verified); FF-F1.** Feedlot placeable 0–60 head, but the calibrated alias resolves at the tool layer, not the catalog loader.

| Claim | Evidence | Source |
|---|---|---|
| `feedlot` catalog id | source-verified | `catalog/animals.ts#parseAnimalCatalog:17-46` |
| 0–60 cap @ 120,000¢ | source-verified | `registry-livestock-sales.ts:1316`, `buyLivestock:1459` |
| `beef_feedlot` alias | **partial** | `canonicalSpeciesId:1361-1376` (tool layer), `calibrated-livestock.ts:27,52-57` (FF-F1) |
| Cash debit + inventory | source-verified | `buyLivestock` ledger/inventory writes |

`createLivestockSystem` is only the tick system. Over-cap/unfunded placement rejected. No runtime probe.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity, catalog and acquisition** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `canonicalSpeciesId`, `buyLivestock`, `cattlePhaseGainFactor`, `thiConceptionPenalty`, `beefCarcassGrade`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
