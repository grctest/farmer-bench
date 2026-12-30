# Verification

Source re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. No runtime probe was executed. Audit parameters: seed `farmbench`, ruleset `realism_v1`, canonical opening state (60-head layer herd `H-001`, 10,000,000¢ cash), horizon 365 days.

## 1. Source symbol anchors

| Anchor | File | Symbol present | Exported | Live caller / loop |
|---|---|---|---|---|
| `automation-assets.ts#AUTOMATION_ASSET_KINDS` | yes | yes | re-exported from `automation-profiles.ts` | `buy_automation`, `automationRuleAssets`, invariants |
| `automation-assets.ts#AUTOMATION_ASSET_PROFILES` | yes | yes | re-exported from `automation-profiles.ts` | purchase, effect, scoring, observe |
| `automation-assets.ts#MAX_AUTOMATION_ASSETS` | yes | yes | yes | `buyAutomationAsset`, invariants, observation |
| `automation-assets.ts#scaleFor` | yes | yes | yes | `scaleForAsset` → `buyAutomationAsset` |
| `automation-assets.ts#buyAutomationAsset` | yes | yes | yes | `buy_automation` tool handler |
| `automation-assets.ts#useAutomationAsset` | yes | yes | yes | `executeAutomationAsset` (Night wear) |
| `automation-assets.ts#serviceAutomationAsset` | yes | yes | yes | `service_automation` tool handler |
| `automation-assets.ts#sellAutomationAsset` | yes | yes | yes | `sell_automation` tool handler |
| `automation-assets.ts#automationLoadKw` | yes | yes | yes | status, observation, Night power gate |
| `automation-assets.ts#automationLoadWithinBackup` | yes | yes | yes | status, observation, Night power gate |
| `automation-assets.ts#assetForRule` | yes | yes | yes | `runNightAutomations` |
| `automation-assets.ts#automationServiceObservation` | yes | yes | yes | `get_automation_status`, `projectAutomationView` |
| `automation-assets.ts#automationAssetConditionAlerts` | yes | yes | yes | `buildObservation` fan-in, `get_automation_status` |
| `automation.ts#runNightAutomations` | yes | yes | yes | `scheduler` Night tick |
| `automation-effects.ts#applyAutomationEffect` | yes | yes | yes | `executeAutomationAsset` |
| `power-system.ts#powerAvailable` | yes | yes | yes | automation, irrigation, observation, status |
| `power-system.ts#generatorUsable` | yes | yes | yes | `powerAvailable`, `advancePowerNight` |
| `power-system.ts#advancePowerNight` | yes | yes | yes | `runNightAutomations` tail |
| `power-system.ts#GENERATOR_REGISTRATION_KW` | yes | yes | yes | infra generator sizing, sale rebuild |
| `power-system.ts#lowGeneratorReserveAlert` | yes | yes | yes | `buildObservation` fan-in, `get_power_status` |
| `tools/registry/operations.ts#buyAutomationAsset` | yes | imported symbol (handler `buy_automation`) | not re-exported by this module | the tool entry invokes the engine function |
| `tick.ts#runTick` | yes | yes | yes | run lifecycle |
| `observe.ts#buildObservation` | yes | yes | yes | observation system |
| `ledger.ts#postLedgerEntry` | yes | yes | yes | purchase/service/upkeep |
| `state/invariants.ts#assertStateInvariants` | yes | yes | yes | tick validation |

### Citation clarification

The prompt cites `src/farmbench/tools/registry/operations.ts#buyAutomationAsset`. That exact identifier is not defined in `operations.ts`; `operations.ts` imports `buyAutomationAsset` from `automation-assets.ts` and exposes it through the registered tool `buy_automation`. The engine function is exported from `automation-assets.ts`. This is a prompt-citation mismatch, not a source defect. (The prior pass mislabeled it as "not exported"; the engine symbol is exported.)

## 2. Cited source files

All present: `automation-assets.ts`, `automation-effects.ts`, `automation.ts`, `power-system.ts`, `tools/registry/operations.ts`, `tick.ts`, `observe.ts`, `observe-views.ts`, `ledger.ts`, `state/invariants.ts`, `infrastructure-service.ts`, `automation-profiles.ts`, `state/advanced-systems-state.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `scoring.ts`, `scenario.ts`, `zone-observability.ts`, `livestock.ts`, `livestock-reserves.ts`.

## 3. Caller audit of "test-only" helper claims

| Helper | Claim | Result |
|---|---|---|
| `automationServiceObservation` | possible test-only | **Refuted** — called by `get_automation_status` and `projectAutomationView` (in `observe-views.ts`, consumed by `buildObservation`). Tests also call it. |
| `automationAssetConditionAlerts` | possible test-only | **Refuted** — called by the `buildObservation` alert fan-in (`observe-views.ts`) and `get_automation_status`. |
| `lowGeneratorReserveAlert` | possible test-only | **Refuted** — called by the `buildObservation` alert fan-in and `get_power_status`. |

## 4. Key traced invariants (source-verified)

- `runNightAutomations` is called only on `completedClock.phase === 'night'` from `createSchedulerSystem.run` (`scheduler/index.ts`).
- Night execution order: `advanceInfrastructureNight` → `advanceDrainageNight` → `advanceWasteInspectionNight` → `chargeAutomationAnnualMaintenance` → `chargeAutomationLabourNight` → rule loop → asset loop → `advancePowerNight`.
- `useAutomationAsset` returns `undefined` when `conditionPct <= 0`; wear is charged once per asset per Night via the `wornAssets` set.
- `applyAutomationEffect('ventilation_controller', …)` mutates `herd.healthPct` by at most `+0.5`, only on a frost Night and only for `housing !== 'range'` herds below 100.

## 5. lat.md references resolved

`scheduler.md` (`#Standing night automations`, `#Capital automation`), `land-water.md`, `weather.md`, `community-welfare.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `environmental-systems.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `invariants.md`. All resolve; `scheduler.md#Capital automation` states the rule layer is authoritative and saved labour changes capacity, not cash.

## 6. Evidence classification summary

| Class | Count |
|---|---|
| `source-verified` | all claims in this report |
| `runtime-probed` | 0 |
| `committed-artifact` | 0 (used for current status) |
| `historical` | 0 (used for current status) |

## 7. Summary

- Anchors checked: 25; missing: 0.
- Zero-caller helpers among the named ones: 0 (all three have non-test live callers).
- Runtime behaviour: **not re-probed**.
