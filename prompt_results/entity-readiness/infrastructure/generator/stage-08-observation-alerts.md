# Stage 08 — Observation and alerts — generator

**Verdict: Partial (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Status tool discloses condition, due, overdue, failed, enabling tool | source-verified | infrastructure.ts:335-387 |
| Observation view omits infrastructure assets | source-verified | observe-views.ts:1505-1604 |
| Notices are included in observation | source-verified | observe.ts:2450, project at observe-views.ts:2965 |
| `INFRASTRUCTURE_FAILED` mapped to repair tool | source-verified | observe-alerts.ts:2247 |
| Due notice has no enabling-tool mapping | source-verified | observe-alerts.ts:2208-2307 (no `INFRASTRUCTURE_INSPECTION_DUE`) |
| Kind-specific notices have no mapping | source-verified | observe-alerts.ts:2208-2307 |

## Trace

- `get_infrastructure_status` (phase `*`) returns each asset plus `overdueDays`, `daysUntilDue`, `enablingTool` (repair / inspect / null), `serviceFactor`, `serviceAvailable`, and, when `fieldId` is set, `blockingCode`/`failedAssetIds`/`failedKinds`/`scope` (:341-384). get_power_status (tools/registry/operations.ts:996-1046) reports available, generatorKw/FuelL, autoTransfer, switch condition and lowReserveAlert; get_infrastructure_status reports condition/due/failed.
- `buildObservation` builds `infrastructure: infrastructureView` (observe.ts:2319,2585), but `projectInfrastructureView` contains machines, structures, power, binDustRisk and winterisation only (observe-views.ts:1505-1604); no infrastructure-asset array. An agent relying on `buildObservation` alone will not see this generator asset's condition/due (F-04).
- Night notices appear in `state.notices` and observation (:2450). `noticeEnablingTool` (observe-alerts.ts:2310-2316) resolves via `NOTICE_TOOL_BY_CODE`; only `INFRASTRUCTURE_FAILED` is mapped (:2247). The `INFRASTRUCTURE_INSPECTION_DUE` notice and the `INFRASTRUCTURE_FAILED_{KIND}` notice both lack entries, so the agent is told an inspection is due or a named kind failed without a discoverable next tool (F-04), despite the notice payload carrying `enablingTool` (infrastructure-assets.ts:1475,1492).

No runtime probe.
