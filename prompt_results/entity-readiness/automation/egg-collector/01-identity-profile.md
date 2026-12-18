# Stage 1: Identity and profile

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `get_automation_status` is one registry entry (operations order 78, phase `*`); `egg_collector` is one row of `AUTOMATION_ASSET_PROFILES` and one member of `AUTOMATION_ASSET_KINDS`. |
| Reachable | PASS | No `available` predicate or `prerequisite` on the status tool, so `availableToolsForState` admits it in every phase. |
| Executed | PASS | Status handler projects persisted assets and the profile table; the Night loop resolves the same profile through `assetForRule`. |
| Effective | PASS | Condition, service due, load, labour and rule mapping all come from the asset state and the one profile table. |
| Observable and recoverable | PASS | Status publishes condition, `serviceDue`, `wornOut`, `enablingTool`, `profiles`, `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `service` and `conditionAlerts`. |
| Settled and durable | PASS | Assets live in `extendedSystems.automationAssets.assets` and are validated by `assertLeverageState`. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run was executed; economics are stage 12. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | `get_automation_status` - `src/farmbench/tools/registry/operations.ts#get_automation_status` (`domain: 'operations'`, `action: 'get_automation_status'`, `phase: '*'`); generated schema keeps only `action` for this read tool. |
| Registration/availability | `operationsToolEntries` (order 78) is spread into `TOOL_REGISTRY` in `src/farmbench/tools/registry.ts`; `isAgentAdmitted` admits it (no `placeholder`, no `agentSafe: false`); `toolsForPhase('*')` includes it; no `available`/`prerequisite`. Exactly one entry named `get_automation_status`; `TOOL_BY_NAME` throws on a duplicate at module load. |
| Handler | `operations.ts` invoke closure: reads `state.extendedSystems?.automationAssets?.assets ?? []`, `state.extendedSystems?.power`, and `AUTOMATION_SERVICE_DUE_CONDITION_PCT`. |
| Engine mutation | None - read-only projection. |
| Scheduler/Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` calls `runNightAutomations` at Night; `src/farmbench/engine/automation.ts#runNightAutomations` resolves `AUTOMATION_ASSET_PROFILES[asset.kind]` for notices and labour. |
| Persisted state/invariants | `AutomationAssetState` in `src/farmbench/engine/automation-assets.ts` (`id`, `kind`, optional `linkedId`, `installedYearIndex`, `installedDay`, `conditionPct`, optional `lastMaintenanceYearIndex`); `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` caps the array at `MAX_AUTOMATION_ASSETS` and bounds kind/condition. |
| Observation | `src/farmbench/engine/observe-views.ts#projectAutomationView` publishes the same service rows plus `ruleBound`, `lastRun` and `maxAssets` inside `projectInfrastructureView`. |
| Ledger/NAV settlement | Capital is not a ledger read by NAV: `src/farmbench/engine/scoring.ts#automationCapitalCents` prices `capitalCents × condition / 100` into the `automation` bucket (forced haircut 0.6). The purchase ledger leg is `equipment` debit / `cash` credit. |
| Exact source symbol | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_KINDS`, `#AUTOMATION_ASSET_PROFILES`, `#automationRepairCostCents`, `#AUTOMATION_POWER_KW`; `src/farmbench/engine/automation-assets.ts#MAX_AUTOMATION_ASSETS`, `#scaleFor`, `#scaleForAsset`. |
| Evidence class | **source-verified** for all rows; the profile numbers are **committed-artifact** (checked-in TS table). |

## Entity-specific checks

- `egg_collector` is present once in `AUTOMATION_ASSET_KINDS` (`automation-profiles.ts` line 13) and once in `AUTOMATION_ASSET_PROFILES` (lines 129-140): `capitalCents: 3_200_000`, `annualMaintenanceCents: 200_000`, `powerKw: 2`, `hoursSavedPerDay: 1.25`, `labourHoursStillRequiredPerDay: 0.5`, `minScale: 200`, `scaleBasis: 'head'`, `targetSpeciesIds: ['layer']`, `ruleKind: 'overnight_work_continuation'` - every number matches the entity brief.
- `MAX_AUTOMATION_ASSETS = 20` is enforced both at purchase and by the invariant; the duplicate gate still allows several collectors when each is linked to a different herd (`linkedId`), so the cap is reachable rather than decorative.
- `scaleFor` counts `Math.max(0, herd.head)` (or `field.acres`) from persisted state and accepts no caller scale value; `scaleForAsset` narrows by `targetSpeciesIds` and `needsPivot`, so a non-layer herd cannot justify an egg collector.
- `get_automation_status` never accepts a cost, condition, kW or scale argument: the read tool's generated schema exposes only `action`, and every number is projected from the profile table or persisted asset state.

## Findings

None at this stage. See [findings-and-fixes.md](findings-and-fixes.md) for the pack-wide items.

Back to the [pack index](README.md).
