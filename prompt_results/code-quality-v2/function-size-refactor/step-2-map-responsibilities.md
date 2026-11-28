# Step 2 — Map responsibilities (pure vs stateful phases)

Responsibility map of the largest offenders, derived from direct source reads. [source-verified]

| Function | Phases | State touch |
|---|---|---|
| `applyHarvestCompletion` (`crop-completion.ts:1438`) | precondition check → cover-termination vs lot settlement → stone-damage draw → three ordered ledger postings | mutates field/crop state, posts ledger |
| `machinery.ts` `hire_contractor` invoke (`:2024`) | service/acres arg parsing → no-service refusal → capacity check → cost posting → field effect | mutates state, posts cost |
| `activateOperationWorkOrder` (`:129`) | ten ordered early returns (validation) → activation commit | mutates work-order state |
| `sellLivestockProduct` (`:356`) | outside action table → grade/settlement branches → ledger | mutates state, posts ledger |
| `createAgronomySystem` / inner run (`:775/781`) | factory assembly → per-field pest/weed/disease phases | inner run mutates state |
| `advanceHerdForTick` / inner run (`:663/692`) | factory assembly → per-cohort herd advance | inner run mutates state |
| `createApiarySystem` / inner run (`:849/860`) | factory assembly → three apiary draws (`:958/1027/1394`) → survivor fold | inner run mutates state |

Pure seams (validation, derived outcomes, formatting) can be extracted freely; mutation/draw sites must stay in place. [source-verified]
