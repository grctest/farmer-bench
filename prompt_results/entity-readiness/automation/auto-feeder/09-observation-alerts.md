# 9. Observation and alerts

## Scope

`get_automation_status`, `get_power_status`, `buildObservation` and the
condition/service alerts; confirm or refute the claim that
`automationServiceObservation`, `automationAssetConditionAlerts` and
`lowGeneratorReserveAlert` have test-only callers.

## Source trace

- `get_automation_status` (`operations.ts`, order 78, phase `*`) publishes
  `rules`, `ruleAssets`, `assetEffects`, `exchange`, per-asset
  `conditionPct` / `wornOut` / `serviceDue` / `enablingTool`, `profiles`,
  `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`,
  `labour`, the `service` observation and `conditionAlerts`.
- `get_power_status` (`operations.ts`, order 80) publishes the power seam,
  `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`,
  `installedSwitchConditionPct`, `lowReserveAlert`, export quote and
  `lastNightExecutions` (`extendedSystems.lastAutomationNight`).
- `buildObservation` (`observe.ts`) calls `v6ObservationViews`, which builds
  `projectInfrastructureView` (`observe-views.ts`); that view calls
  `projectAutomationView(state)` and returns `automation` with `rules`,
  per-asset `conditionPct`, `serviceDue`, `wornOut`, `serviceCostCents`,
  `serviceDueDay`, `powerKw`, `powered`, `ruleBound`, `lastRun`,
  `totalLoadKw`, `labour` and a catalog, plus `power.pausedAutomation`.
- The observation alert fan-in (`observe-views.ts`, `alertFanIn`) includes
  `automationAssetConditionAlerts(state)` (mapped to `kind: 'event'`) and
  `lowGeneratorReserveAlert(state)`. Both carry `enablingTool`.
- Caller audit (refutes the test-only suspicion):
  - `automationServiceObservation` is called by `operations.ts`
    (`get_automation_status`) and `observe-views.ts`
    (`projectAutomationView`).
  - `automationAssetConditionAlerts` is called by `operations.ts`
    (`get_automation_status`) and `observe-views.ts` (alert fan-in).
  - `lowGeneratorReserveAlert` is called by `operations.ts`
    (`get_power_status`) and `observe-views.ts` (alert fan-in).
  All three have live production callers; the prior "test-only" note is
  refuted.
- Notice→tool mapping: `NOTICE_TOOL_BY_CODE` maps
  `AUTOMATION_SERVICE_DUE` and `AUTOMATION_ASSET_WORN_OUT` to
  `service_automation`, `AUTOMATION_NO_FEED` to `order_input`,
  `AUTOMATION_FEED_HELD` to `manage_livestock`, `POWER_UNAVAILABLE` to
  `get_power_status`, `GENERATOR_LOW_RESERVE` to `refuel_generator`.
  `AUTOMATION_RULE_ADVISORY` is absent (message-only guidance).

## Findings

- **AF-L2 (Low)** — `get_automation_status` does not return `lastNight` or a
  per-rule bound/advisory status; the last execution is only in
  `get_power_status.lastNightExecutions` and the observation. Advisory notices
  have no structured `enablingTool` even though the text names tools.
- **AF-L3 (Low)** — `POWER_UNAVAILABLE`'s structured tool is always
  `refuel_generator` even with no generator; `get_power_status`'s top-level
  `enablingTool` is `settle_power_export`, not an outage recovery action.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Status tool exposes condition, serviceDue, load, labour, alerts | source-verified | `operations.ts` `get_automation_status` |
| `buildObservation` exposes automation view with `ruleBound` and `lastRun` | source-verified | `observe.ts#buildObservation`; `observe-views.ts#projectAutomationView` |
| Condition/worn alerts name `service_automation` | source-verified | `automation-assets.ts#automationAssetConditionAlerts`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE` |
| Low generator reserve alert has a live caller and names `refuel_generator` | source-verified | `power-system.ts#lowGeneratorReserveAlert`; `operations.ts`; `observe-views.ts` |
| All three helpers have production callers, not test-only | source-verified | grep over `src/farmbench` (ops + observe-views) |
| Status tool omits last execution (AF-L2) | source-verified | `get_automation_status` data shape |

## Judgement

**Functional; observation surface is rich.** The prior "test-only callers"
suspicion is refuted. The dedicated status tool has two small completeness
gaps (AF-L2) and one hint mismatch (AF-L3).

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional; Low completeness gaps

**Post-remediation (2026-12-30):** AF-L2/AF-L3 implemented —
`get_automation_status` publishes `lastNight`, `boundAssetIds`,
`advisoryRuleIds` and per-rule `boundAssetId`/`advisory`; advisory notices
carry a structured enabling tool and `AUTOMATION_RULE_ADVISORY` maps to
`set_automation`; `get_power_status` publishes a conditional recovery hint.
Verified by `tests/unit/engine/auto-feeder-readiness.test.ts`.
