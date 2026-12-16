# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | `harvest_field` / zoned harvest |
| Handler | `registry-work-order-harvest.ts` |
| Engine mutation | `crop-completion-harvest.ts#applyHarvestCompletion` mints the graded lot (`harvestToInventory`), removes the stand, writes `combineLossApplied`, `crackedGrainPct`, `dockageCentsPerBu`, `rockIngestionDowntimeDays`, harvest summary; `postHarvestLedger` posts rock repair and stone damage; `applyHarvestDowntime` sets `outOfService`/`readyTick` |
| Persisted state | lot, machine condition/out-of-service, harvest summary, field history |
| Observation | result carries loss/dockage; notices |
| Recovery | repair, unload, dry |
| Buyer/disposal gate | graded lot |
| Ledger/NAV | repair debit; lot value |
| Exact source symbol | `crop-completion-harvest.ts#postHarvestLedger` |
| Evidence class | source-verified |

**Verdict: PASS.**
