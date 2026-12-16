# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | pump fails, fence/gate fails, culvert blocks, generator fails |
| Engine | `infrastructureFieldGate`, `pumpDependentOrdersGate`, `waterSystemStatus`, `farm-security.ts#theftExposureFactor`, `predationRisk`/`checkBarnHygiene`, `powerAvailable` -> `pausedAutomationAssetsForState`, `drainageRunoffStampsFor`. |
| Spread path | blocked ditch -> flooded fields; failed fence/gate -> escape/predation/theft; pump -> irrigation + stock water + milking; generator -> automation pause |
| Persistence | failure flags |
| Observation | drainage, predation, power alerts |
| Recovery | repair/clear outlet/service |
| Buyer/disposal gate | damaged output gates |
| Ledger/NAV | repair and crop loss |
| Exact source symbol | `infrastructure-service.ts#infrastructureFieldGate`; `power-system.ts#powerAvailable` |
| Evidence class | source-verified |

**Verdict: PASS.**
