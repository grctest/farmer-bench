# Gate 6 - Observable and actionable

| Trace field | Evidence |
|---|---|
| Public tool/action | `get_infrastructure_status`, `get_drainage_status`, `get_machinery_status` |
| Observation/alert | due/failed infrastructure notices with ids and repair tool; attachment mismatch at verdict; loader training/fatigue refusal; storm damage notice |
| Recovery action | named (`repair_infrastructure_asset`, `train_worker`, `repair_machine`) |
| Buyer/disposal gate | n/a |
| Ledger/NAV | read-only |
| Exact source symbol | `infrastructure-service.ts#infrastructureFailureCode`; `labor.ts#loaderOperatorSafetyGate` |
| Evidence class | source-verified |

**Verdict: PASS.**
