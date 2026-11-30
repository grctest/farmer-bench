# Stage 1 — Identity, catalog and acquisition

**Verdict: fully functional (source-verified).** `layer` is a real catalog choice with a live 1,500-head cap; the 60-hen starter is a prompt convention published as a guide value, not a catalog purchase default.

| Claim | Evidence | Source |
|---|---|---|
| Catalog loads `layer` | source-verified | `catalog/animals.ts#parseAnimalCatalog:17-46` |
| 1,500 cap enforced by live caller | source-verified | `registry-livestock-sales.ts:1316`, `livestock-constants.ts:50`, `buyLivestock:1459` |
| Debit cash / post inventory | source-verified | `buyLivestock` ledger + inventory writes |
| Starter 60 published | source-verified (now-fixed) | `tools/livestock/livestock.ts:50`, `animals.json:8` |

`createLivestockSystem` is only the tick system; `buyLivestock` creates the herd. Over-cap/unfunded purchases are rejected without minting birds. No runtime probe was run.

## Renewal (current source, 2026-11-30)

**Stage 1 — Identity, catalog and acquisition** is **fully functional** against current source. Live symbols for this path include `parseAnimalCatalog`, `buyLivestock`, `HERD_CAPACITY_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `poultry.ts#setIncubatorEggs/#advanceLayerProgramNight/#poultryFlockObservation`, `species-husbandry.ts#SPECIES_CHORES`, `cullClassForHerd`, `livestockSaleGate`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
