# Gate 6 — Observable and actionable

**Verdict: Pass with caveat (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Status tools for infrastructure, power, automation, sensors, predation, water ops |
| Handler | `infrastructureFailureCode` (`infrastructure-service.ts:291`), `automationAssetConditionAlerts` (`automation-assets.ts:653`), `lowGeneratorReserveAlert` (`power-system.ts:776`), `predationAlerts` (`predation.ts:849`), `waterOpsAlerts` (`water-operations.ts:1005`) |
| Engine mutation | read-only |
| Scheduler / Night caller | notices on mutation |
| Persisted state | notices |
| Observation | cause, ids, deadline, `enablingTool` |
| Recovery action | named per notice |
| Buyer / disposal gate | n/a |
| Ledger / NAV | n/a |
| Exact source symbol | `infrastructureFieldGate` (returns ids/kinds/tool) |
| Evidence class | source-verified |

Cause, ids and repair tool are disclosed for infrastructure and pump gates. Caveat: a predation alert does not name fence failure because that cause is not consumed (F14-1).
