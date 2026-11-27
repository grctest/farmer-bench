# Stage 08 — Observation and alerts — pump

Gate classification: **Partially functional (raw status live; overdue/enabling tool missing)**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: `get_infrastructure_status` returns raw assets, phase `*` | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries:267-282` |
| source-verified: observation view has no infrastructure-asset array | `src/farmbench/engine/observe-views.ts#projectInfrastructureView:1440-1538` |
| source-verified: `INFRASTRUCTURE_FAILED` maps to `repair_infrastructure_asset` | `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:2026` |
| source-verified: `INFRASTRUCTURE_INSPECTION_DUE` has no enabling-tool mapping | `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080, #noticeEnablingTool:2083` |
| source-verified: notices are projected with optional enablingTool | `src/farmbench/engine/observe-views.ts:2867-2880` |
| source-verified: `buildObservation` includes the infrastructureView | `src/farmbench/engine/observe.ts:2209,2438` |

## Full implementation trace

Public tool/action: `get_infrastructure_status` and `buildObservation` (read-only).
Schema/registration: status tool is registered once, phase `*`, domain `operations`, read-only by name convention (tools/registry.ts:574).
Reachable/executed: the handler returns `state.extendedSystems?.infrastructure?.assets ?? []` unchanged (infrastructure.ts:276-281); dispatcher read tools are callable in non-interactive phases (dispatcher.ts:989-1056).
Effective/observable: the payload discloses `conditionPct`, `dueDay`, `failed`, `failedYearIndex`, `failedDay`, `repairCostCents` and `fieldId`, so an agent can derive overdue days itself, but no computed `overdueDays`, `daysUntilDue`, service status or `enablingTool` is published (finding F-06). The failed notice carries a repair hint via `noticeEnablingTool`; the due notice does not, and `projectInfrastructureView` contains no asset list even though it is named infrastructure (source-verified).
Recovery: `repair_infrastructure_asset` is the published next enabling tool for failure notices; `inspect_infrastructure_asset` is not published for due notices.
Evidence class: source-verified; no runtime probe.

## Entity-specific conclusion (pump, due day 110)

PARTIAL live consumer: `field-work.ts#irrigate_field` reads `failedInfrastructureKinds(state, field.id)` and rejects with `IRRIGATION_ASSET_FAILED` when `well` or `pump` is failed (field-work.ts:172-179). This blocks creation of a new irrigation work order and names the failed assets. There is NO live read of pump condition for stock water (`livestock-tick.ts#...` reports stock-water loss from `water_system`, not from the pump asset), and no water-service field on `get_infrastructure_status`.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
