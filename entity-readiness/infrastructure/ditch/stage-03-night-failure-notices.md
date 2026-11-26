# Stage 03 — Night failure and notices — ditch

Gate classification: **Partially functional (Night caller and notices live; due notice lacks enabling tool)**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: night risk `min(0.9, ((100-condition)/100)*0.2 + overdueDays*0.002)` | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight:1218-1221` |
| source-verified: seeded `infrastructure-night:<year>:<id>` draw | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight:1222-1228` |
| source-verified: failure stamps plus -15 condition on a failed draw | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight:1229-1237` |
| source-verified: emits `INFRASTRUCTURE_FAILED` / `INFRASTRUCTURE_INSPECTION_DUE` | `src/farmbench/engine/infrastructure-assets.ts#advanceInfrastructureNight:1267-1283` |
| source-verified: live Night caller with run seed | `src/farmbench/engine/automation.ts#runNightAutomations:318-329` |
| source-verified: <=100 bounded inventory and invariant gate each tick | `src/farmbench/engine/infrastructure-assets.ts#assertInfrastructureState:1100-1160; tick.ts#runTick:99-104` |
| source-verified: `INFRASTRUCTURE_FAILED` maps to `repair_infrastructure_asset`, due notice has no mapping | `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1989-2080` |

## Full implementation trace

Public tool/action: none (Night system). The enabling surface is `get_infrastructure_status` (phase `*`) and the notice code→tool map.
Registration/availability: `advanceInfrastructureNight` is not a tool; it is a pure Night mutation called unconditionally at the head of `runNightAutomations` (automation.ts:326-329), which the scheduler invokes on the night phase (scheduler/index.ts:1847).
Executed: when `seed` is non-empty, for each non-failed asset not inspected this year and past its due day it rolls a seeded draw; failure writes `failed`, `failedYearIndex`, `failedDay` and `conditionPct = max(0, condition-15)` (infrastructure-assets.ts:1209-1238). The `seed === undefined` path emits notices but performs no failure mutation, so a seedless caller would be notice-only (source-verified); the live Night caller always supplies one (default `'farmbench'`).
Persisted state/invariants: notices carry unique ids via `uniqueNoticeId` (:1270-1276); asset stamps satisfy the invariant contract.
Observation/alert: notices are projected into `NoticeObservation` with `enablingTool` from `noticeEnablingTool` (observe-views.ts:2867-2880); the failed code resolves, the due code does not (finding F-06).
Ledger/NAV: no posting at Night for infrastructure failure and no NAV bucket (finding F-03).
Evidence class: source-verified; no runtime probe.

## Entity-specific conclusion (ditch, due day 90)

NO live consumer of the ditch condition for drainage service. Tile drainage reads `state.fields[*].drainage.waterwayCondition` inside `effectiveDrainageCoefficientMmPerDay` (src/farmbench/engine/tile-drainage.ts), which is a separate field seam with no link to `extendedSystems.infrastructure.assets`. The only live consequences of a failed ditch are the generic work-order block (`infrastructureBlocksField`) and the generic pasture gate (`housing.ts#canAssignPasture`). `ditch_mowing` is an advisory chore (task-assignments.ts#TASK_KIND_SPECS) with no condition read.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.
