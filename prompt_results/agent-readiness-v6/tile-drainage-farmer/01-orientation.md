# 01 Orientation

## Scope

Trace `get_field_status`, `get_drainage_status`, `manage_water_ops action=status`, and
`get_infrastructure_status`: are waterlogging, outlets, blowouts, condition, and inspection
dues visible with enabling tools?

## Evidence matrix

| Field | `get_field_status` | `get_drainage_status` | `manage_water_ops action=status` | `get_infrastructure_status` |
|---|---|---|---|---|
| Registration | `observability.ts` order 1.5, name `get_field_status`, domain `observe`, action `get_field_status`, phase `'*'` (**source-verified**) | `infrastructure.ts` order 60.01, name `get_drainage_status`, domain `operations`, action `get_drainage_status`, phase `'*'`, `readOnly: true` (**source-verified**) | `water-operations.ts` order 105.1, name `manage_water_ops`, domain `water`, action `manage_water`, phase `'M/A/E'` (**source-verified**) | `infrastructure.ts` order 59.94, name `get_infrastructure_status`, domain `operations`, action `get_infrastructure`, phase `'*'` (**source-verified**) |
| Provider schema | generated closed schema from `fallbackArgKeysFor`; `fieldId`/`field_id`, `field_ids`, `include_zones`, `cursor`, `limit` (read-narrowed); no `dry_run` (**source-verified**) | generated closed read schema; `field_id` only (**source-verified**) | `schemaWithExtraArgs('manage_water_ops','water', …)` + `action`/`verb` enum; no `dry_run` (**source-verified**) | generated read schema; no arguments (**source-verified**) |
| Availability predicate | `availableToolsForState` → `isToolAvailableInPhase('*')`, `isAgentAdmitted`, no `prerequisite` (**source-verified**) | same, no `prerequisite` (**source-verified**) | same, phase `M/A/E`; night dispatcher lock blocks replay (**source-verified**) | same, no `prerequisite` (**source-verified**) |
| Handler | `getFieldStatus.invoke` (`observability.ts#getFieldStatus`) (**source-verified**) | `get_drainage_status.invoke` (`infrastructure.ts`) (**source-verified**) | `waterOpsToolEntries[0].tool.invoke`, `case 'status'` (**source-verified**) | `get_infrastructure_status.invoke` (**source-verified**) |
| Engine mutation | none (read-only) | reads `state.fields[].drainage`, `weatherForRunDay`, `slopePctForField` | calls `waterOpsFor(state)` / `waterOpsAlerts(state)` | reads `state.extendedSystems.infrastructure.assets` |
| Scheduler/Night caller | n/a | n/a | `waterOpsFor` shared with `armFrostProtection`, `checkStockWater`, etc. | n/a |
| Persisted state / invariants | reads `FieldState.trafficable`, `field.drainage`; validated by `assertDrainageState` | same | reads `extendedSystems.waterOps`, fields | reads `InfrastructureState`; validated by `assertInfrastructureState` |
| Observation / alerts | `field.trafficable`, `trafficabilityReason`, `waterFilledPoreSpace`, `drainage{…}`, `tileInstalled`, `tileBlowout`, `tileConditionPct`, `effectiveDrainageMmPerDay`, `waterwayConditionPct` | `blowoutProbability`, `retentionPct`, `outletControl`, `outletBlocked`, `outletSetDay`, `infrastructureServiceFactor`, `enablingTool` per row | `outlets[]`, `frostArms`, `troughChecks`, `pivots`, `alerts[]` | `conditionPct`, `dueDay`, `overdueDays`, `daysUntilDue`, `failed`, `serviceFactor`, `serviceAvailable`, `enablingTool`, optional `blockingCode`/`failedAssetIds` |
| Ledger / NAV | none (read) | none (read) | none (read) | none (read) |
| Evidence class | **source-verified** | **source-verified** | **source-verified** | **source-verified** |

## Trace notes

- **Waterlogging is visible.** `get_field_status` publishes `waterFilledPoreSpace` from
  `waterFilledPoreSpace(field.soil)` and `trafficabilityReason` from
  `soilTrafficabilityReason(field.soil)`; `observe-alerts.ts` emits `soil:wfps:<field>`
  above `DENITRIFICATION_ONSET_WFPS` with `enablingTool: 'get_drainage_risk'` (**source-verified**).
  `get_drainage_status` adds `retentionPct` and `blowoutProbability` per field (**source-verified**).
- **Outlets are visible** in `get_drainage_status` (`outletControl`, `outletBlocked`,
  `outletSetDay`, `retentionPct`), in `manage_water_ops action=status` (`outlets[]`), and in
  the observation projection `drainageRetentionReadout` (**source-verified**).
- **Blowout is visible** in `get_field_status` (`tileBlowout`, `tileBlowoutDetail`) and
  `get_drainage_status` (`tileBlowout`, `blowoutProbability`); the alert
  `drainage:blowout:<field>` names `repair_tile` (**source-verified**). Caveat: the alert text
  says "throttled to 15%" while the effective coefficient also applies the 0.6 condition
  penalty (TD-08) (**source-verified**).
- **Condition and inspection dues are visible.** `get_infrastructure_status` computes
  `overdueDays` from `infrastructureOverdueDays`, `daysUntilDue` from
  `Math.max(0, asset.dueDay - clock.day)`, `enablingTool` = `repair_infrastructure_asset`
  (failed) or `inspect_infrastructure_asset` (overdue) (**source-verified**).
- **Enabling tools exist** on every row (`install_tile` / `repair_tile` / `manage_water_ops`
  in `get_drainage_status`; `install_tile` on `get_field_status.tileInstallPreview` in the
  observation projection; `repair_infrastructure_asset` / `inspect_infrastructure_asset` in
  `get_infrastructure_status`) (**source-verified**).
- **Orientation gap (Low).** `get_field_status` reports `trafficable: true` while
  `trafficabilityReason` still reports the raw-soil `saturated` on a tile-reopened field
  (`observability.ts#getFieldStatus`), because one reads `field.trafficable` and the other
  re-derives `soilTrafficabilityReason(field.soil)` (**source-verified**).
- **`manage_water_ops action=status` does not itself report waterlogging/WFPS or blowout**;
  the agent reaches those from `get_field_status` / `get_drainage_status`, both always
  available in every phase (**source-verified**).

## Status

- Evidence class: **source-verified** only
- Runtime probe: not performed
- Outcome: Orientation tools are exposed, reachable and informative; no blocking defect.

