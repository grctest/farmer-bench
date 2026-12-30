# 9. Observation and alerts

## Scope

Whether the agent can see `auto_scraper` condition, load, rule, last execution
and next enabling tool through `get_automation_status`, `get_power_status`,
`buildObservation` and the condition/service alerts. Also confirm/refute the
prompt's "test-only callers" note for the observation helpers.

## Source trace

- **`get_automation_status`** (`operations.ts:940`): publishes `assets` (each
  with `conditionPct`, `wornOut`, `serviceDue`, `enablingTool`),
  `conditionAlerts` (`automationAssetConditionAlerts`), `service`
  (`automationServiceObservation`), `totalLoadKw`, `backupCapacityKw`,
  `loadWithinBackup`, `backupCoversLoad`, `labour` (`automationLabourHoursForState`),
  `rules`, `ruleAssets`, `assetEffects`, `profiles` and `security`.
- **`get_power_status`** (`operations.ts:1045`): publishes `power`, `available`,
  `generatorKw`, `generatorFuelL`, `autoTransfer`, `lowReserveAlert`
  (`lowGeneratorReserveAlert`), `lastNightExecutions`
  (`extendedSystems.lastAutomationNight`) and the export quote. It does not
  expose `auto_scraper` condition (that is in `get_automation_status`).
- **`buildObservation`**: `projectInfrastructureView` calls
  `projectAutomationView` (`observe-views.ts:3997`), which publishes per-asset
  `conditionPct`, `serviceDue`, `wornOut`, `serviceCostCents`,
  `serviceDueDay`, `powerKw`, `powered`, `ruleKind`, `ruleBound`, `lastRun`
  (`applied`, `reason`), plus `rules`, `totalLoadKw` and `backupCapacityKw`.
  `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` are merged
  into the observation alert fan-in (`observe-views.ts:7643`), so condition and
  reserve alerts reach the agent.
- **Live callers (refuting the prompt's "test-only" note):**
  - `automationServiceObservation` is called by `get_automation_status`
    (`operations.ts`) and `projectAutomationView` (`observe-views.ts`);
  - `automationAssetConditionAlerts` is called by `get_automation_status` and
    the observation alert fan-in;
  - `lowGeneratorReserveAlert` is called by `get_power_status`
    (`operations.ts`) and the observation alert fan-in.
  None of these three helpers is test-only.
- **Last execution gap:** `get_automation_status` does not include
  `extendedSystems.lastAutomationNight`; an agent must read
  `get_power_status.lastNightExecutions` or the observation `automation` slice.
  `AUTOMATION_RULE_ADVISORY` is not in `NOTICE_TOOL_BY_CODE` and is appended
  without an `enablingTool`, so its structured hint is absent (the text names
  the tools). See AS-L2 in [findings-and-fixes.md](findings-and-fixes.md).
- **Enabling-tool integrity:** notice enabling tools are validated against the
  live registry by `noticeEnablingTool`/`validateRegisteredToolReference`.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| Status exposes condition, service due and load | source-verified | `get_automation_status` |
| Status exposes alerts and service observation | source-verified | `automationAssetConditionAlerts`; `automationServiceObservation` |
| Observation exposes per-asset condition and last run | source-verified | `projectAutomationView`; `buildObservation` |
| `lowGeneratorReserveAlert` is live, not test-only | source-verified | `operations.ts`; `observe-views.ts` |
| Condition/service helpers are live, not test-only | source-verified | `operations.ts`; `observe-views.ts` |
| `get_automation_status` omits last execution | source-verified | handler data has no `lastNight` field |
| `AUTOMATION_RULE_ADVISORY` lacks a structured enabling tool | source-verified | `runNightAutomations`; `NOTICE_TOOL_BY_CODE` |

## Judgement

**Functional.** Condition, load, rule and next tools are disclosed through the
status tool, power status and observation, and the helper-caller concern is
refuted. The last-execution disclosure is split across tools (AS-L2), which is
a Low friction issue rather than a hidden state.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional (Low disclosure gap AS-L2)
