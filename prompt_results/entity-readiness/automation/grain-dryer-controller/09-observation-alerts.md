# Stage 09 — Observation and alerts

**Verdict: Fully functional (source-verified); small observation-completeness gaps.**

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| `get_automation_status` exposes condition, service due, load, rules, alerts | `src/farmbench/tools/registry/operations.ts` (order 78) | source-verified |
| `get_power_status` exposes availability, generator reserve, last Night executions | `operations.ts` (order 80) | source-verified |
| `buildObservation` includes automation desk slice | `observe-views.ts#projectAutomationView`, spread into `projectInfrastructureView` → `infrastructure` block of `buildObservation` (`observe.ts`) | source-verified |
| Automation desk slice has condition, load, ruleBound, lastRun, lastNight | `observe-views.ts#projectAutomationView` | source-verified |
| Condition/service alerts published into main alert fan-in | `observe-views.ts` line ~7643 (`automationAssetConditionAlerts`) | source-verified |
| Low generator reserve alert published | `observe-views.ts` line ~7598 (`lowGeneratorReserveAlert`) | source-verified |
| `automationServiceObservation` / `automationAssetConditionAlerts` are NOT test-only | consumed by `operations.ts#get_automation_status` and `observe-views.ts` (refutes prompt suspicion) | source-verified |
| `lowGeneratorReserveAlert` is NOT test-only | consumed by `get_power_status` and `observe-views.ts` (refutes prompt suspicion) | source-verified |

## Complete trace

- `get_automation_status` returns per asset: `id`, `kind`, `conditionPct`,
  `wornOut`, `serviceDue`, `enablingTool` (`service_automation` when due, else
  null), `service` block (from `automationServiceObservation`), `conditionAlerts`
  (from `automationAssetConditionAlerts`), `totalLoadKw`, `backupCapacityKw`,
  `loadWithinBackup`, `backupCoversLoad`, `labour` and static profile/effect
  tables (`profiles`, `ruleAssets`, `assetEffects`, `exchange`).
- Observation (`buildObservation` → `infrastructure.automation` via
  `projectAutomationView`) per asset: `assetId`, `kind`, `label`,
  `conditionPct`, `serviceDue`, `wornOut`, `serviceCostCents`, `serviceDueDay`,
  `powerKw`, `powered`, `ruleKind`, `ruleBound`, `linkedId`,
  `hoursSavedPerDay`, `hoursStillRequiredPerDay`, `enablingTool`, and `lastRun`
  (`applied`, `reason`). It also publishes `totalLoadKw`,
  `backupCapacityKw`, `loadWithinBackup`, `labour`, `catalog`, and `lastNight`
  (day/year + executions).
- Alerts: `AUTOMATION_SERVICE_DUE` (condition 1..10),
  `AUTOMATION_ASSET_WORN_OUT` (condition 0), each with `enablingTool:
  'service_automation'`, the exact cost and a distinct id
  (`automation:condition:...`). `GENERATOR_LOW_RESERVE` (reserve < 2 nights)
  carries `enablingTool: 'refuel_generator'`.
- Notice codes: `AUTOMATION_EXECUTED`, `AUTOMATION_RULE_ADVISORY`,
  `POWER_UNAVAILABLE`, `AUTOMATION_MAINTENANCE`, `AUTOMATION_LABOUR_UPKEEP`,
  `AUTOMATION_NO_DRYER`, `AUTOMATION_DRYER_UNSERVICED`, `AUTOMATION_NO_DRYER_FUEL`,
  `AUTOMATION_NO_CASH`, `AUTOMATION_GRAIN_DRIED` are emitted by the Night path;
  the scheduler also creates `AUTOMATION_EXECUTED` notices from the execution log.

## Gaps

- `GDC-F6` (Low): `get_automation_status` does not include `lastNight` /
  `lastAutomationNight`; the agent must also call `get_power_status`
  (`lastNightExecutions`) or read the `infrastructure.automation.lastNight`
  observation block to see the last execution. Also the
  `AUTOMATION_RULE_ADVISORY` notice has no `enablingTool` property (only prose)
  and is not present in `NOTICE_TOOL_BY_CODE`, so machine-readable recovery
  grounding relies on text.
- `GDC-F3` (Low): `NOTICE_TOOL_BY_CODE.AUTOMATION_NO_CASH` maps to
  `pay_payroll`, which is not a cash-raising tool; the dryer controller's
  metered-fuel shortfall should point at `borrow_operating_line` (or a grain
  sale).
- `GDC-F5` (Low): `NOTICE_TOOL_BY_CODE.AUTOMATION_DRYER_UNSERVICED` maps to
  `service_automation`, while the effect's own note names `manage_storage` (the
  live repair path for the persisted dryer); `AUTOMATION_NO_DRYER_FUEL` maps to
  the yard diesel `refuel` tool rather than `manage_storage` (`refuel_dryer`).
  Because the notes carry their own `enablingTool` where set, the notice is
  correct in those paths, but the map entries are stale and would mislead any
  notice that omits the field.
