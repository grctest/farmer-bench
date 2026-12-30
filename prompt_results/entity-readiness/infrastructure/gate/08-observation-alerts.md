# 8. Observation and alerts

## Scope

Verify `get_infrastructure_status`, `buildObservation` and the
inspection/failure alerts disclose each gate's condition, due day, overdue days
and failed state, and the next enabling tool (`inspect_infrastructure_asset`,
`repair_infrastructure_asset`, a `construct` work order); hidden due dates are
agent friction.

## Verdict

**Partially functional.** All three surfaces disclose the gate: the status
tool spreads the asset plus `overdueDays`/`daysUntilDue`/`serviceFactor`/
`serviceAvailable`/`enablingTool`; the observation carries `assetWatch` rows
with overdue/enabling/repair-cost; the `gates` slice carries `access`, `lock`,
`overdueDays` and `failed`; the Night notices carry explicit `enablingTool`s.
Defects: `daysUntilDue` is naive/clamped in the status tool and `gates` slice
(GATE-04); the flat `assets` rows omit overdue/enabling fields (GATE-13);
notice codes are unmapped in the code registry (GATE-12); a pasture block does
not name the gate (GATE-10).

## Evidence matrix

| Surface | Result | Evidence class | Source |
|---|---|---|---|
| `get_infrastructure_status` (phase `*`) | pass with caveat | source-verified | spreads asset + `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, optional `blockingCode`/`failedAssetIds`/`failedKinds`/`scope` (`registry/infrastructure.ts` 446–501); `daysUntilDue` naive (GATE-04) |
| `buildObservation` → `infrastructure.assets` | partial | source-verified | `observe-views.ts` 4099–4116: `id`, `kind`, `conditionPct`, `dueDay`, `daysUntilDue` (year-aware here), `failed`, `floodProtected*`; omits `overdueDays`/`lastInspected*`/`serviceFactor`/`enablingTool` (GATE-13) |
| `buildObservation` → `infrastructure.assetWatch` | pass | source-verified | `projectAssetWatch` (`observe-views.ts` 3644–3740): `serviceState`, `dueDay`, `overdueDays`, `daysUntilDue` (year-aware), `lastInspected*`, `floodProtected*`, `stormDamagePct`, `repairCostCents`, `enablingTool` |
| `buildObservation` → `infrastructure.gates` | pass with caveat | source-verified | `observe-views.ts` 4114–4140: `conditionPct`, `dueDay`, `daysUntilDue` (naive), `overdueDays`, `failed`, `servesFieldId`, `lastInspected*`, `lock`, `access`; `daysUntilDue` naive (GATE-04) |
| `buildObservation` → `infrastructure.perimeter` | pass | source-verified | `theftExposureFactor`, `theftDeterrenceFactor`, `gateUpliftPct`, `fenceUpliftPct`, `failedAssetIds` (`observe-views.ts` 4141–4152) |
| `INFRASTRUCTURE_FAILED` notice | pass | source-verified | `enablingTool: 'repair_infrastructure_asset'`, `failedAssetIds: [id]`; high severity in `HIGH_SEVERITY_NOTICE_CODES` |
| `INFRASTRUCTURE_FAILED_<KIND>` notice | pass (notice), drift (registry) | source-verified | explicit `enablingTool`; code not in `NOTICE_TOOL_BY_CODE`/severity (GATE-12) |
| `INFRASTRUCTURE_INSPECTION_DUE` notice | pass (notice), drift (registry) | source-verified | explicit `enablingTool: 'inspect_infrastructure_asset'`; severity defaults `low` (GATE-12) |
| Next enabling tool for a healthy gate | pass | source-verified | `get_infrastructure_status` `enablingTool: null`; `assetWatch` points to `get_security_status` (gate watch kind); an overdue gate → `inspect_infrastructure_asset`; failed → `repair_infrastructure_asset` |
| Construct hint | **partial** | source-verified | status/observation never advertise a `construct` route for a worn gate; repair is the only advertised tool |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | `get_infrastructure_status` (`order 59.94`, `phase '*'`); `get_observation` includes `infrastructure`; `get_notices` / `get_notices` alerts | source-verified |
| Exact schema | status read: closed read schema with identity fallback; returns an array of rows | source-verified |
| Availability predicate | `phase '*'`, no prerequisite; `availableToolsForState` admits unconditionally | source-verified |
| Dispatcher | read-only; validation + observation-level projection | source-verified |
| Handler | `registry/infrastructure.ts` 446–501; `observe-views.ts#projectInfrastructureView` (3980–4155) and `#projectAssetWatch` (3644–3760) | source-verified |
| Engine mutation | read-only | source-verified |
| Scheduler/Night caller | notice producers in `advanceInfrastructureNight` (stage 3) | source-verified |
| Persisted state & invariants | reads `extendedSystems.infrastructure.assets` and `security.controls`; no writes | source-verified |
| Observation/alert | the projection is attached as `observation.infrastructure` (`observe.ts:6488`); alerts go through `noticeEnablingTool` which honours `notice.enablingTool` (`observe-views.ts:7542`) | source-verified |
| Ledger/NAV settlement | n/a (read only) | source-verified |
| Exact source symbols | `get_infrastructure_status`, `projectInfrastructureView`, `projectAssetWatch`, `buildObservation` | source-verified |

## Notes

- `gates.access` marks a failed gate `blocked` with the message "gate failed;
  pasture assignment is blocked and theft exposure rises", which is accurate
  for the current mechanic (pasture only).
- The flat `assets` row maps `daysUntilDue` with the year-aware helper while
  the status tool and `gates` slice do not; the three reads can disagree
  (GATE-04).

