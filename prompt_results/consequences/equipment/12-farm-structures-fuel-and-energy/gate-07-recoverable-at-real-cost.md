# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | `repair_structure`, `repair_infrastructure_asset`, sandbag, incident response, refuel/delivery, generator service, climate service |
| Engine | condition gain bounded; storm stamp clears only at full condition per the lat contract; fuel cleanup restores litres but never clears contamination; incident actions once-keyed. |
| Recovery gain | bounded. |
| Persistence | history retained. |
| Observation | receipts. |
| Buyer/disposal gate | post-repair resale. |
| Ledger/NAV | once. |
| Exact source symbol | `emergency-response.ts#incidentResponseOnceKey`; `fuel-pricing.ts#postFuelTankLeakCostOnce` |
| Evidence class | source-verified |

**Verdict: PASS.**
