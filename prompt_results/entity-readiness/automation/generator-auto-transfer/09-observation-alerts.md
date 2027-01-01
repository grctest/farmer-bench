# 09 — Observation and alerts

## Scope verdict

**Fully functional (source-verified)** on disclosure; Low finding F-06 on the
top-level `get_power_status` enabling tool.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| `get_automation_status` discloses condition/service/load/rules | Pass | source-verified | `operations.ts` line 940 |
| `get_power_status` discloses seam/switch/fuel/executions | Pass | source-verified | `operations.ts` line 1045 |
| `buildObservation` exposes automation + power views | Pass | source-verified | `observe-views.ts` lines 3866, 4150–4190, 7598–7650 |
| Condition/service alerts wired | Pass | source-verified | `automationAssetConditionAlerts` live callers |
| Reserve alert wired | Pass | source-verified | `lowGeneratorReserveAlert` live callers |
| Helpers are not test-only | **Confirmed live** | source-verified | see caller list below |
| Correct top-level next tool on power status | **Fail** | source-verified | F-06 always `settle_power_export` |

## Trace

- **`get_automation_status`** (operations, phase `*`): returns `rules`,
  `ruleAssets`, `assetEffects`, `exchange`, per-asset `conditionPct`,
  `wornOut`, `serviceDue`, `enablingTool`, `profiles`, `totalLoadKw`,
  `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`, `labour`,
  `service` (`automationServiceObservation`), `conditionAlerts`
  (`automationAssetConditionAlerts`) and `security`.
- **`get_power_status`** (operations, phase `*`): returns the `power` seam,
  `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`,
  `installedSwitchConditionPct`, `lowReserveNights`, `lowReserveAlert`,
  `exportQuote`, `outageHazard`, `lastNightExecutions`, `enablingTool:
  'settle_power_export'` and a note that the transfer switch is installed at
  purchase.
- **`buildObservation` → `buildObservationTail`** (`observe.ts` line 5509,
  `observe-views.ts` line 7459):
  - `infrastructure.automation` (`projectAutomationView`, line 3866): rules,
    ruleKinds, per-asset condition/serviceDue/wornOut/powered/ruleBound/
    `lastRun`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, labour,
    catalog and `lastNight`;
  - `infrastructure.power`: grid state, cause, remaining days, fuel, kW,
    autoTransfer, `installedAutomationLoadKw`, `generatorReserveHours`,
    `pausedAutomation`, `criticalLoads`, export fields;
  - alerts fan-in includes `automationAssetConditionAlerts(state)` (line 7643)
    and `lowGeneratorReserveAlert(state)` (line 7598);
  - notices (including `AUTOMATION_RULE_ADVISORY`, `POWER_UNAVAILABLE`) are
    mapped into observation notices at line 7748.
- **Helper callers (confirming/refuting the prompt's suspicion):**
  - `automation-assets.ts#automationServiceObservation`: called from
    `get_automation_status` (`operations.ts` line 980),
    `projectAutomationView` (`observe-views.ts` line 3867) and
    `automationAssetConditionAlerts` (line 849) — **not test-only**.
  - `automation-assets.ts#automationAssetConditionAlerts`: called from
    `get_automation_status` (line 981) and the observation alert fan-in
    (`observe-views.ts` line 7643) — **not test-only**.
  - `power-system.ts#lowGeneratorReserveAlert`: called from
    `get_power_status` (`operations.ts` line 1086) and the observation alert
    fan-in (`observe-views.ts` line 7598) — **not test-only**.
- **Alerts:** `AUTOMATION_SERVICE_DUE` and `AUTOMATION_ASSET_WORN_OUT` both map
  to `service_automation` (`observe-alerts.ts` lines 5576–5577);
  `GENERATOR_LOW_RESERVE` maps to `refuel_generator` (line 5633); an empty
  generator publishes a `generator_refuel` deadline (line 1189).
- **Persisted state/invariants:** reads `extendedSystems.automationAssets`,
  `extendedSystems.power`, `extendedSystems.lastAutomationNight`,
  `automation.rules`; no mutation.
- **Ledger/NAV:** read-only status/observation.

## Findings

- **F-06 (Low):** `get_power_status` sets the top-level `enablingTool` field to
  `'settle_power_export'` unconditionally. During an outage or low reserve, the
  next action is `refuel_generator`, `service_automation` or `buy_automation`
  (and those are exposed in nested fields), so the top-level hint is misleading.
  See findings-and-fixes.md.

**Post-implementation (2026-12-30):** F-06 is implemented and verified; the
top-level tool is derived from the current power blocker. See
`findings-and-fixes.md#Implementation status`.
