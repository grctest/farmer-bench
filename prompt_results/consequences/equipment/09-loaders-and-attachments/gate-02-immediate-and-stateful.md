# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | construct work order |
| Engine mutation | `infrastructure-assets.ts#applyInfrastructureConstruction` adds condition (published `CONSTRUCT_CONDITION_GAIN_PCT` = 10) and stamps `lastConstructWorkOrderId`/`lastConstructMachineId`; loader takes wear and fuel. |
| Persisted state | asset condition, construct stamps, loader condition/hours/fuel |
| Observation | asset status |
| Recovery | inspect/repair/rework |
| Buyer/disposal gate | asset NAV from condition |
| Ledger/NAV | construction cost posted |
| Exact source symbol | `infrastructure-assets.ts#applyInfrastructureConstruction` |
| Evidence class | source-verified |

**Verdict: PASS.**
