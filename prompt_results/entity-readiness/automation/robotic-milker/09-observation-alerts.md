# 9. Observation and alerts

## Scope

`get_automation_status`, `get_power_status`, `buildObservation` and the
condition/service alerts must disclose condition, load, rule, last execution and
next tool; confirm or refute that `automationServiceObservation`,
`automationAssetConditionAlerts` and `lowGeneratorReserveAlert` are test-only.

## Stage verdict

**Partial (source-verified).** Condition, service, load, rule binding, alerts
and observation last-run are all live; the status tool does not publish last
execution, and the status/power tools do not name a next tool for a failed
power gate.

## Evidence matrix

| Check | Source | Evidence class | Result |
|---|---|---|---|
| `get_automation_status` condition/service/load/rule | `operations.ts#get_automation_status` | source-verified | Pass |
| `get_automation_status` last execution | same | source-verified | **Fail (F-03)** |
| `get_power_status` last execution | `operations.ts#get_power_status` (`lastNightExecutions`) | source-verified | Pass |
| `buildObservation` automation slice | `observe-views.ts#buildObservationTail` → `projectAutomationView` | source-verified | Pass (`lastRun`, `lastNight`, `powered`, `ruleBound`) |
| Condition/service alerts in observation | `observe-views.ts#buildObservationTail` | source-verified | Pass |
| `automationServiceObservation` live callers | `operations.ts`, `observe-views.ts` | source-verified | Refuted test-only claim |
| `automationAssetConditionAlerts` live callers | `operations.ts`, `observe-views.ts` | source-verified | Refuted test-only claim |
| `lowGeneratorReserveAlert` live callers | `observe-views.ts`, `operations.ts` | source-verified | Refuted test-only claim |
| Enabling tool mapping | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` | source-verified | Pass in source; `lat.md/providers.md` drift (F-06) |

## Full trace

- **Public tool/action**: `get_automation_status` (order 78, phase `*`),
  `get_power_status` (order 1051, phase `*`), `get_observation` (the observation
  tail is part of `buildObservation`).
- **Exact schema**: `get_automation_status` admits `action`; `get_power_status`
  admits `generatedKwh`; `get_observation` admits the standard read keys.
- **Handler**: `get_automation_status` returns:
  - `rules`, `ruleAssets` (all profile rule kinds; includes `set_milking` →
    `['robotic_milker']`, effect `night_effect`), `assetEffects`,
    `exchange` (resale true, no reassignment);
  - per asset: `id`, `kind`, `conditionPct`, `wornOut`, `serviceDue`,
    `enablingTool: 'service_automation' | null`, and for robotic_milker
    `milkingEffect: 'stamp-only: ...'`;
  - `profiles`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`,
    `backupCoversLoad`, `labour`, `service`, `conditionAlerts`, `security`.
  - It does **not** include `extendedSystems.lastAutomationNight` or per-asset
    `lastRun` (F-03).
- **Engine mutation**: read-only projections.
- **Scheduler / Night caller**: the observation tail is rebuilt by
  `buildObservation` after every tick; `projectAutomationView` reads
  `extendedSystems.lastAutomationNight` and `boundAssetIdsForRules`.
- **Persisted state / invariants**: read-only from
  `extendedSystems.automationAssets`, `state.automation.rules`,
  `extendedSystems.power`, `extendedSystems.lastAutomationNight`.
- **Observation / alert**:
  - `automationAssetConditionAlerts(state)` maps each due asset to
    `AUTOMATION_SERVICE_DUE` or `AUTOMATION_ASSET_WORN_OUT` with
    `enablingTool: 'service_automation'`;
  - `lowGeneratorReserveAlert(state)` emits `GENERATOR_LOW_RESERVE` with
    `enablingTool: 'refuel_generator'`;
  - both are spread into `buildObservationTail`'s alert fan-in
    (`observe-views.ts`, around lines 7598 and 7643);
  - `NOTICE_TOOL_BY_CODE` maps `AUTOMATION_SERVICE_DUE` and
    `AUTOMATION_ASSET_WORN_OUT` to `service_automation`;
    `AUTOMATION_EXECUTED` → `get_action_capacity`.
- **Ledger / NAV settlement**: none (read-only).
- **Exact source symbols**:
  `src/farmbench/tools/registry/operations.ts#get_automation_status`,
  `#get_power_status`, `src/farmbench/engine/automation-assets.ts#automationServiceObservation`,
  `#automationAssetConditionAlerts`, `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert`,
  `src/farmbench/engine/observe-views.ts#projectAutomationView`,
  `#buildObservationTail`, `src/farmbench/engine/observe.ts#buildObservation`,
  `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`.
- **Evidence class**: `source-verified`.

## Findings

- **F-03 (Medium)**: `get_automation_status` does not disclose last execution;
  an agent using the dedicated status tool cannot see whether the last Night ran
  or why it was skipped (it must call `get_power_status` or the full
  observation).
- **F-05 (Low)**: no next enabling tool for `loadWithinBackup: false` in the
  status tool; `get_power_status` points at `settle_power_export` generally.
- **F-06 (Low)**: `lat.md/providers.md` says `AUTOMATION_ASSET_WORN_OUT` maps
  to `buy_automation`; source maps it to `service_automation`. Documentation
  drift only.
- The "test-only callers" claim is **refuted** for all three helpers: they are
  called by live status and observation paths.

## Regression scenarios

- Positive: `get_automation_status` on a serviced idling robot reports
  `conditionPct`, `serviceDue`, `totalLoadKw: 6`, `loadWithinBackup`, rule
  assignment and `conditionAlerts`; `buildObservation` reports its `lastRun`
  after a Night.
- Negative: with condition 0, both the status tool and the observation alerts
  return `AUTOMATION_ASSET_WORN_OUT` with `enablingTool: 'service_automation'`;
  after F-03's fix, `get_automation_status` must also carry the last execution
  reason.
