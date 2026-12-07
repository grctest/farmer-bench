# Gate 6 - Observable and actionable

`get_apiary_quality`, `apiaryAlerts` and sale gates must disclose cause, severity, ids, deadline and
enabling tool in time.

| Trace item | Evidence |
|---|---|
| Alerts | `apiaryAlerts` publishes bloom gap, dead colony, siting-hazard (with `%` honey/value cost) and other due work (bees.ts:844-916). |
| Projection | `apiaryObservationProjection` (apiary-quality.ts:1148+) and `get_apiary_quality` (tools/registry/foundation.ts) expose hive siting factor, split readiness, winter risk and varroa factor (observe-views.ts:2796-2800). |
| Sale gate | Honey sale consumes `buyerChannelGate` (registry-livestock-sales.ts:1004); hive sale refuses distressed colonies (bees.ts:1959-1973). |
| Gap | Hive sale refusal/readout does not surface honey taint/grade as a reason (see finding B1). |

## Verdict: Partially functional
Alerts and status project cause and severity with ids, and sale gates exist. The hive-exit observation does not disclose taint/grade risk, and drift readouts use a different model than the engine (B2).
