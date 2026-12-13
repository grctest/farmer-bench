# Stage 2 - What it actually does versus what it only records

Verdict: **Fully functional** (the contract has real colony and field effects).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| Contract binds specific colony ids | acceptance selects living, healthy, unreserved colonies and stores `colonyIds` | source-verified: `src/farmbench/tools/livestock/registry-apiary-contracts.ts:385-440` |
| Colonies move onto the contracted field | apiary seams are updated to the offer's `fieldId` at signing | source-verified: `registry-apiary-contracts.ts:507-525` |
| Active-contract read reflects it | `activePollinationContractColonyIds` filters accepted contracts by year and day window | source-verified: `src/farmbench/engine/bees.ts:761-776` |
| Pollination effect consumed | the harvest/completion and agronomy paths use the active rented colony ids for pollination | source-verified: `src/farmbench/engine/crop-completion-harvest.ts:1085,1190`; `src/farmbench/engine/agronomy.ts:1255` |
| Not only a record | colonies leave on-farm contribution and the field's pollination factor changes during the window | source-verified: `src/farmbench/engine/bees.ts:816-840`; `bees.ts:1088` |
| Settlement at Night | `createApiarySystem` settles accepted contracts as income/expense with once-keys | source-verified: `src/farmbench/engine/bees.ts:1650-2000` |
