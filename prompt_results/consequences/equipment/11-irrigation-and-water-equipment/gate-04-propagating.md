# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | pump failure, burst pipe, expired right |
| Engine | `infrastructure-assets.ts#pumpDependentOrdersGate`, `#applyPumpDependentOrderExposure` (once per field/day, code `PUMP_DEPENDENT_ORDER_BLOCKED_CODE`); `water-rights.ts#pipeBurstIrrigationGate`; `water-operations.ts#waterSystemStatus` (stock water refuses on a failed pump); dairy/milking water dependency. |
| Spread path | pump fails -> irrigation orders blocked, stock water refused, milking/cooling at risk |
| Persistence | failed asset flag, burst stamp |
| Observation | notices with ids |
| Recovery | repair pump, repair burst, acquire right |
| Buyer/disposal gate | crop/livestock output gates |
| Ledger/NAV | repair and crop loss |
| Exact source symbol | `infrastructure-assets.ts#pumpDependentOrdersGate` |
| Evidence class | source-verified |

**Verdict: PASS.**
