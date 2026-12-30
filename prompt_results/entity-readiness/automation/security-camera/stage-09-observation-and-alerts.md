# Stage 9 — Observation and alerts

## What was checked

- `get_automation_status` (`operations.ts:940`, phase `*`) publishes:
  - `rules`, `ruleAssets`, `assetEffects`, `exchange`;
  - `assets[]` with `conditionPct`, `wornOut`, `serviceDue`, `enablingTool`;
  - `profiles`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`,
    `backupCoversLoad`, `labour`, `service` (`automationServiceObservation`),
    `conditionAlerts` (`automationAssetConditionAlerts`);
  - `security { camerasPowered, theftDeterrenceFactor, cameraEffect, note }`.
- `get_power_status` (`operations.ts:1045`, phase `*`) publishes `power`,
  `available`, `generatorKw`, `generatorFuelL`, `autoTransfer`,
  `installedSwitchConditionPct`, `lowReserveAlert`, and
  `lastNightExecutions`.
- `buildObservation` (`observe.ts:5509`) → `buildObservationTail` →
  `projectInfrastructureView` (`observe-views.ts:3976`) includes
  - `automation: projectAutomationView(state)` (`:3866`): `assets[]` with
    `conditionPct`, `serviceDue`, `wornOut`, `serviceCostCents`,
    `serviceDueDay`, `powerKw`, `powered`, `ruleKind`, `ruleBound`,
    `hoursSavedPerDay`, `hoursStillRequiredPerDay`, `enablingTool`,
    `lastRun`; plus `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`,
    `labour`, `lastNight`;
  - `securityStatus: securityStatusView(state)` (controls, alarms, patrol
    cover, theft deterrence breakdown, camera list with condition and powered);
  - alert fan-in includes `automationAssetConditionAlerts(state)` (`:7643`)
    and `lowGeneratorReserveAlert` (`:7598`).
- `v6ObservationViews` (`observe.ts:287`) adds
  `security { cameraCount, wornCameraCount, coverageLost, enablingTool }`
  (`:367-372`).
- "Test-only caller" suspicion: **refuted** (see
  [verification.md](verification.md)). All three helpers have live callers in
  the status tools and the observation tail.

## Trace

| Step | Detail |
|---|---|
| Public tool / action | `get_automation_status` (`operations.ts:940`), `get_power_status` (`operations.ts:1045`), `get_security_status` (`farm-security.ts:122`), `get_observation` |
| Provider schema | read-only allow-listed keys; `get_security_status` drops `siteId` (SC-M4) |
| Availability | phase `*`, no predicate |
| Handler | status handlers read state; `buildObservation` assembles the tail |
| Engine mutation | none (read-only) |
| Scheduler / Night caller | observation system runs after finance in `CANONICAL_SYSTEM_ORDER` |
| Persisted state | reads `extendedSystems.automationAssets`, `power`, `security`, `lastAutomationNight`, `automation.rules` |
| Invariants | n/a (read-only) |
| Observation / alert | condition/service/worn alerts, low-reserve alert, `AUTOMATION_EXECUTED` notices |
| Ledger / NAV | n/a |
| Exact source symbol | `get_automation_status`, `get_power_status`, `buildObservation`, `projectAutomationView`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert` |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| Condition/service/load in status | `operations.ts:940-997` | source-verified |
| `lastNightExecutions` in power status | `operations.ts:1090-1098` | source-verified |
| Observation automation view + alerts | `observe-views.ts:3866-3965`, `:7598`, `:7643` | source-verified |
| `v6` camera count/worn coverage | `observe.ts:355-372` | source-verified |
| Live callers for the three helpers | `operations.ts:980-981,1086`, `observe-views.ts:3867,7598,7643` | source-verified |

## Findings

- **SC-M3 (Low)**: `camerasPowered` is `installedSecurityCameras(state) > 0`,
  i.e. serviced + powered, mis-named.
- **SC-M4 (Low)**: `get_security_status` handler accepts `siteId` but the
  generated read schema drops it.
- **SC-M8 (Low)**: `get_automation_status` omits `lastAutomationNight`.

## Outcome

**Fully functional** with minor disclosure gaps (SC-M3, SC-M4, SC-M8); the
test-only claim is refuted.

