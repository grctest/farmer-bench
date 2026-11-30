# Stage 9 — Observation and alerts (`ventilation_controller`)

**Gate: fully functional (source-verified).**

## Evidence matrix

| Claim | Exact source symbol | Evidence class |
| --- | --- | --- |
| Status tool exposes condition/load/rule | `operations.ts#get_automation_status` (927–969) | source-verified |
| Condition/service alerts live callers | `observe-views.ts` (2695), `operations.ts` (960) | source-verified |
| Power reserve alert live caller | `observe-views.ts` (2656), `operations.ts` (1039) | source-verified |
| Generic observation sees automation | `observe.ts` (185–210), `observe-views.ts` (1085–1087) | source-verified |

## Complete trace

- **Exposed/observable:** `get_automation_status` emits per-asset `conditionPct`, `serviceDue`, `wornOut`, `enablingTool`, plus `profiles`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour`, `service` and `conditionAlerts`. `buildObservation`/`observe-views.ts` fold automation load and condition alerts into the agent observation.
- **Effective:** the last execution and rule binding appear in the Night execution log surfaced through the scheduler (`scheduler/index.ts#createSchedulerSystem` 1877–1884) and in `runNightAutomations` notices.
- **Refutation of stale claim:** `automation-assets.ts#automationServiceObservation`/`#automationAssetConditionAlerts` and `power-system.ts#lowGeneratorReserveAlert` are **not test-only** — direct production callers are `operations.ts#get_automation_status` and `observe-views.ts` (confirmed by grep of current `src/`).
- **Evidence:** source-verified; runtime not probed.

No finding for this stage (the "test-only caller" claim is resolved).

## Renewal (current source, 2026-11-30)

**Stage 9 — Observation and alerts (`ventilation_controller`)** is **fully functional** against current source. Live symbols for this path include `buyAutomationAsset`, `assetForRule`, `useAutomationAsset`, `sellAutomationAsset`, `runNightAutomations`, `automation-effects.ts#autoVentilation`, `power-system.ts#GENERATOR_REGISTRATION_KW`, `get_power_status`, `assertStateInvariants`. No finding remains open for this stage. Evidence is **source-verified** by direct reads; no runtime provider, dispatcher probe or full test suite was run, so no `runtime-probed` claim is made.
