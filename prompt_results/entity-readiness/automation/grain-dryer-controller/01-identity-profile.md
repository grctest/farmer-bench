# Stage 1: Identity and profile

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `grain_dryer_controller` is one member of the closed `AUTOMATION_ASSET_KINDS` tuple; `buy_automation` is a single provider-visible operations entry (order 76). |
| Reachable | PASS | `buy_automation` is phase `M/A/E` with no `available`/`prerequisite` predicate; the 60-acre scale gate is satisfiable by leasing/buying land. |
| Executed | PASS | Profile rows drive purchase, load, labour, Night effect and status from one table. |
| Effective | PASS | Every published number is read from `AUTOMATION_ASSET_PROFILES`; no caller supplies capital, kW, hours or minimum scale. |
| Observable and recoverable | PASS | `get_automation_status` publishes `profiles`, per-asset condition/service and `totalLoadKw`; `get_power_status` publishes the power seam. |
| Settled and durable | PASS | Profile values are immutable constants; asset state persists on `extendedSystems.automationAssets`. |
| Repeatable and economical | PARTIAL | Identity is repeatable; economics are assessed in stage 12 and are negative. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `buy_automation` (`action: buy_automation`), generated schema keys `action`, `assetKind`, `kind`, `linkedId` (raw tool table plus common handler keys). | source-verified |
| Registration/availability predicate | `operationsToolEntries` order 76, domain `operations`, phase `M/A/E`, no `available` gate; provider-visible because `placeholder` is unset. | source-verified |
| Handler | `src/farmbench/tools/registry/operations.ts#operationsToolEntries` `buy_automation` invoke → `isAutomationAssetKind` then `buyAutomationAsset`. | source-verified |
| Engine mutation | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` reads `AUTOMATION_ASSET_PROFILES[kind]`. | source-verified |
| Scheduler/Night caller | Profile values reach the Night loop through `runNightAutomations` (`automationLabourHoursForState`, `chargeAutomationAnnualMaintenance`, `executeAutomationAsset`). | source-verified |
| Persisted state/invariants | `extendedSystems.automationAssets.assets` bounded by `MAX_AUTOMATION_ASSETS`; `assertLeverageState` checks the cap and 0..100 condition. | source-verified |
| Observation | `get_automation_status` returns `profiles: AUTOMATION_ASSET_PROFILES`; `projectAutomationView` publishes `label`, `powerKw`, `ruleKind`, `hoursSavedPerDay`, `hoursStillRequiredPerDay`. | source-verified |
| Ledger/NAV settlement | Capital posts `equipment`/`cash` once; NAV prices `automationCapitalCents` = capital × condition / 100 in the `automationAssets` bucket. | source-verified |
| Exact source symbol | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS`, `#AUTOMATION_ASSET_PROFILES` (`grain_dryer_controller`), `#AUTOMATION_POWER_KW`. | source-verified |

## Entity-specific checks

- **Profile numbers.** `grain_dryer_controller` is 900,000c capital, 70,000c annual maintenance, 8 kW, 0.5 h/day saved, 0.25 h/day still required, minimum scale 60, basis `acres`, rule kind `overnight_work_continuation` (`src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES`). All match the assignment.
- **Bounded asset set.** `AUTOMATION_ASSET_KINDS` has exactly nine kinds and `MAX_AUTOMATION_ASSETS` is 20 (`src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS`).
- **Scale is state-derived.** `scaleFor` sums `field.acres` (or live herd head) from persisted `FarmState`, optionally narrowed by the profile's species/pivot predicate and an `onlyId` filter; the caller never supplies a scale number (`src/farmbench/engine/automation-assets.ts#scaleFor`, `#scaleForAsset`).
- **Status exposes condition, due service and load.** `get_automation_status` maps each asset with `wornOut`, `serviceDue`, `enablingTool`, and publishes `service: automationServiceObservation(state)`, `conditionAlerts`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup` and `labour` (`src/farmbench/tools/registry/operations.ts#operationsToolEntries`).
- **No caller-supplied profile values.** `buy_automation` ignores any caller capital/maintenance/kW key; the generated schema does not even declare them, and the handler echoes only engine values.
- **Power table is derived, not duplicated.** `AUTOMATION_POWER_KW` is built from the profile rows, and `power-system.ts` re-exports it rather than keeping a second literal table.

## Findings

- None at this stage.

Back to the [pack index](README.md).
