# Stage 1 - Orientation

**Verdict: Exposed and Effective in source; runtime not re-probed.**

Four read-only tools give the uptime engineer its picture before spending: `get_power_status` (grid state, generator kW/fuel, switch condition, load availability, low-reserve alert), `get_automation_status` (rules, assets, load, service due state), `get_infrastructure_status` (asset condition and service deadlines) and `get_machinery_status` (machines and condition).

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_power_status` | `src/farmbench/tools/registry/operations.ts:877`, phase `*` | source-verified |
| Exposed | `get_automation_status` | `operations.ts:779`, phase `*` | source-verified |
| Exposed | `get_infrastructure_status` | `src/farmbench/tools/registry/infrastructure.ts:391` | source-verified |
| Exposed | `get_machinery_status` | `src/farmbench/tools/registry/machinery.ts:655` | source-verified |
| Reachable | no prerequisite | read-only handlers, no `available` predicate | source-verified |
| Executed | state-derived reads | `powerAvailable`, `lowGeneratorReserveAlert`, `powerExportQuoteCents` (`power-system.ts:816`); `automationLoadKw`, `automationLoadWithinBackup`, `automationServiceObservation` (`automation-assets.ts`) | source-verified |
| Effective | grid/generator truth is persisted `PowerState` | `state.extendedSystems.power` (`power-system.ts:90-96`) | source-verified |
| Effective | switch condition comes from assets, not a caller | `installedSwitchConditionPct` from `generator_auto_transfer` assets (`operations.ts:918-925`) | source-verified |
| Observable | next enabling tools named | `enablingTool: 'service_automation'` per asset (`operations.ts:800-804`), `enablingTool: 'settle_power_export'` | source-verified |
| Settled | n/a | no mutation | source-verified |
| Repeatable | pure reads | same state, same output | source-verified |
| Runtime | a full season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Availability is generator-coverage aware | `powerAvailable` (`power-system.ts:236-247`) | source-verified |
| Load is the rated draw of serviced assets | `installedAutomationLoadKw` (`:159-166`) | source-verified |
| Low-reserve alert is published | `GENERATOR_LOW_RESERVE_NIGHTS = 2` (`:99`), `lowGeneratorReserveAlert` (`:816`) | source-verified |
| Automation status lists engine-run rule/asset pairs | `automationRuleAssets()` (`operations.ts:787`) | source-verified |
| Endurance readout disagrees with burn | `generatorReserveHoursForState` (`:177-184`) vs `generatorNightFuelLitres` (`:349-361`) | source-verified (see P-39-03) |

## Gaps

- `generatorReserveHours` is labelled hours at load but is computed as `fuelL / loadKw`, ignoring the published 0.05 L/kW-night burn and the night length; see P-39-03.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
