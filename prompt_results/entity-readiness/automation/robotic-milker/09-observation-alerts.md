# Stage 9 — Observation and alerts

**Verdict: Partially functional.** Condition, load, rule and next-tool data are published through the status tool and the observation, and the previously suspected “test-only” helpers are live. Last-execution reporting is broken or absent (RM-11), and power hints disagree (RM-14).

## Published surfaces

| Surface | What it discloses | Exact source |
|---|---|---|
| `get_automation_status` | installed assets with `wornOut`, `serviceDue`, `enablingTool`, `milkingEffect`; `rules`; `ruleAssets`; `assetEffects`; `exchange`; `profiles`; `totalLoadKw`; `backupCapacityKw`; `loadWithinBackup`; `labour`; `service`; `conditionAlerts`; security block | `operations.ts#get_automation_status` |
| `get_power_status` | power seam, `available`, generator kW/fuel, switch condition, low-reserve alert, export quote, outage hazard, `lastNightExecutions`, standalone surplus | `operations.ts#get_power_status` |
| `projectAutomationView` (operations observation) | rules (with `assetId` when present), `ruleKinds`, assets with condition/service/cost/due day/power/rule kind/`ruleBound`/linked id/hours/`enablingTool`/`lastRun`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour`, `maxAssets`, `lastNight` | `observe-views.ts#projectAutomationView` |
| Operations power block | grid state, cause, outage remaining, fuel, kW, auto transfer, installed load, reserve hours, paused automation assets | `observe-views.ts#projectOperationsView` |
| Alert fan-in | `automationAssetConditionAlerts` (`AUTOMATION_SERVICE_DUE`/`AUTOMATION_ASSET_WORN_OUT`, both `service_automation`) and `lowGeneratorReserveAlert` (`GENERATOR_LOW_RESERVE`, `refuel_generator`) | `observe-views.ts` alert assembly; `automation-assets.ts#automationAssetConditionAlerts`; `power-system.ts#lowGeneratorReserveAlert` |

## The “test-only callers” claim is refuted

Current source calls `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` from live tool and observation paths, not only tests:

- `operations.ts#get_automation_status` → service, condition alerts, low reserve (power status);
- `observe-views.ts#projectAutomationView` → service;
- `observe-views.ts` alert fan-in → condition alerts and generator reserve;
- `observe-views.ts#projectOperationsView` → paused automation and load.

## RM-11: last execution

- `get_automation_status` has no `lastAutomationNight`/last-execution field at all; the raw Night log is only exposed by `get_power_status` (`lastNightExecutions`).
- `projectAutomationView` looks up an asset's last run with `executions.find(item => item.ruleId === \`asset:${asset.assetId}\`)`. But when a rule executes an asset, `runNightAutomations` records `ruleId: rule.id` (e.g. `AUTO-set_milking`), not `asset:<id>`; `asset:<id>` entries are only written for assets that did **not** execute (unbound or power-paused). So a working milker shows `lastRun: null`, while a failed one shows a reason. The observation is exactly inverted for success.

## Enabling-tool hints

- Condition and worn-out alerts name `service_automation` (correct).
- `NOTICE_TOOL_BY_CODE` in `observe-alerts.ts` still maps `AUTOMATION_ASSET_WORN_OUT` to `buy_automation`, but no notice carries that code (it is an alert code) and the live alert says `service_automation`. The map entry is stale/contradictory.
- `POWER_UNAVAILABLE` notices carry no structured `enablingTool`.
- `get_power_status` top-level `enablingTool` is always `settle_power_export`, even during an outage or with empty fuel.

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| Status tool publishes condition, service, load and next tool | source-verified | `operations.ts#get_automation_status` |
| Observation publishes the automation desk slice | source-verified | `observe-views.ts#projectAutomationView` |
| Condition and reserve helpers have live callers | source-verified | `operations.ts`; `observe-views.ts` (lines above) |
| `lastRun` matches only `asset:<id>` executions | source-verified | `observe-views.ts#projectAutomationView`; `automation.ts#runNightAutomations` |
| Status tool omits the last Night log | source-verified | `operations.ts#get_automation_status` vs `#get_power_status` |
| Stale worn-out → `buy_automation` map entry | source-verified | `observe-alerts.ts#NOTICE_TOOL_BY_CODE` |

## Findings

- **RM-11 (Medium)** — last-execution observation missing/mismapped.
- **RM-14 (Low)** — enabling-tool hint inconsistencies.
