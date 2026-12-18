# Stage 9: Observation and alerts

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_automation_status` and `get_power_status` are provider-visible; `buildObservation` carries the automation and power views. |
| Reachable | PASS | Both tools are phase `*` and stateless-gated. |
| Executed | PASS | The projection helpers are called from the live tools and the observation tail. |
| Effective | PASS | Condition, service due, load, rule binding and last Night execution are published from the same helpers the Night loop uses. |
| Observable and recoverable | PASS | Every alert carries the resolving tool, except the advisory notice noted below. |
| Settled and durable | PASS | Views derive from persisted state; no parallel counter. |
| Repeatable and economical | PASS | Read-only projections, no state change. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `get_automation_status` (no args), `get_power_status { generatedKwh? }`. |
| Registration/availability predicate | Operations domain, phase `*`; no state predicate. |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries`. |
| Engine mutation | None (`readOnly` path in the dispatcher projects through observability). |
| Scheduler/Night caller | Observation reads the persisted `lastAutomationNight` written by the Night loop. |
| Persisted state/invariants | `automationAssets`, `automation.rules`, `power`, `lastAutomationNight`; all invariant-checked. |
| Observation | `projectInfrastructureView` → `automation: projectAutomationView(state)`, `power`, `pausedAutomation`; alert fan-in includes `automationAssetConditionAlerts` and `lowGeneratorReserveAlert`. |
| Ledger/NAV settlement | None. |
| Exact source symbol | `src/farmbench/engine/automation-assets.ts#automationServiceObservation`, `#automationAssetConditionAlerts`; `src/farmbench/engine/power-system.ts#lowGeneratorReserveAlert`; `src/farmbench/engine/observe-views.ts#projectAutomationView`. |

## Entity-specific checks

- **Prior suspicion refuted.** The prompt notes suggested `automationServiceObservation`, `automationAssetConditionAlerts` and `lowGeneratorReserveAlert` might be test-only. Source shows live callers: `get_automation_status` calls the first two (`operations.ts` lines 917-918), `get_power_status` calls the third (line 1017), and `buildObservation` calls all three through `projectAutomationView` and the alert fan-in (`observe-views.ts` lines 2707, 5080, 5035). They are not test-only.
- **What is disclosed.** `get_automation_status`: rules, ruleAssets, assetEffects, exchange capabilities, per-asset `wornOut`/`serviceDue`/`enablingTool`, profiles, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, labour, service observation, condition alerts, security. `get_power_status`: power seam, `available`, generator kW/fuel, switch condition, low-reserve alert, export quote, outage hazard, `lastNightExecutions`, `enablingTool`.
- **What is missing.** `get_automation_status` does not publish `ruleBound` or each asset's last execution (the observation view does); `get_power_status` publishes load only indirectly through the observation, not the kW itself. The controller's dryer target/condition/fuel are not in the engine observation at all (GDC-11).
- **Alert tool mapping.** `AUTOMATION_SERVICE_DUE` → `service_automation` (correct). `AUTOMATION_ASSET_WORN_OUT` → `buy_automation` (wrong; purchase is refused as a duplicate - GDC-06). `AUTOMATION_RULE_ADVISORY` is absent from the map, so the notice has no `enablingTool` (GDC-07).
- **Paused automation.** `pausedAutomationAssetsForState` lists serviced assets with a rated draw when power is unavailable, and the observation publishes their ids, so an outage pause is visible rather than silent.

## Findings

- `GDC-06` **Medium** - worn-out notice-code map points at `buy_automation`.
- `GDC-07` **Medium** - advisory notice lacks an enabling tool.
- `GDC-11` **Medium** - dryer asset omitted from the engine observation.
- `GDC-20` **Low** - status readout gaps (rule binding, last run, backup capacity basis).

Back to the [pack index](README.md).
