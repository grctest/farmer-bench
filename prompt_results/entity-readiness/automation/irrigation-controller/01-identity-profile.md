# Stage 1: Identity and profile

**Stage verdict: Fully functional** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `irrigation_controller` is one member of `AUTOMATION_ASSET_KINDS` (`src/farmbench/engine/automation-profiles.ts`), with exactly one profile row in `AUTOMATION_ASSET_PROFILES`. No duplicate or shadow registration exists. |
| Reachable | PASS | `buy_automation`, `set_automation`, `get_automation_status`, `service_automation` and `sell_automation` are registered by `src/farmbench/tools/registry/operations.ts#operationsToolEntries` in the `operations` domain with no `available` predicate; `get_automation_status` is phase `'*'`. |
| Executed | PASS | The profile's `ruleKind` is `irrigation_timer`, which is in `AUTOMATION_RULE_KINDS` (`src/farmbench/engine/state/advanced-systems-state.ts`). |
| Effective | PASS | `powerKw` is the only source for `AUTOMATION_POWER_KW` (`automation-profiles.ts#AUTOMATION_POWER_KW`), which `installedAutomationLoadKw` and the status tool read. |
| Observable and recoverable | PASS | `get_automation_status` returns `profiles: AUTOMATION_ASSET_PROFILES`, per-asset condition/service fields, `totalLoadKw`, `backupCapacityKw` and `loadWithinBackup` (`src/farmbench/tools/registry/operations.ts#get_automation_status`). |
| Settled and durable | PASS | `assets` live on `extendedSystems.automationAssets`, validated by `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState`. |
| Repeatable and economical | N/A | Economic repeatability is Stage 12. |

## Trace

- **Profile numbers (committed-artifact / source-verified).** `AUTOMATION_ASSET_PROFILES.irrigation_controller` = `{ label: 'Irrigation controller', capitalCents: 1_200_000, annualMaintenanceCents: 90_000, powerKw: 2, hoursSavedPerDay: 0.5, labourHoursStillRequiredPerDay: 0.25, minScale: 40, scaleBasis: 'acres', needsPivot: true, ruleKind: 'irrigation_timer' }`. Every number matches the prompt.
- **Bounded inventory.** `MAX_AUTOMATION_ASSETS = 20` (`automation-assets.ts`), re-checked at purchase and by the invariant (`assets.length > MAX_AUTOMATION_ASSETS` throws).
- **Scale from state.** `scaleFor(state, basis, filter)` sums `Math.max(0, field.acres)` over `state.fields` (acres basis) or `Math.max(0, herd.head)` over `state.livestock` (head basis); `scaleForAsset` adds the species and `needsPivot` filters. No caller supplies a scale value.
- **Status surface.** `get_automation_status` publishes each asset with `wornOut`, `serviceDue`, `enablingTool`, plus `service: automationServiceObservation(state)`, `conditionAlerts: automationAssetConditionAlerts(state)`, `labour: automationLabourHoursForState(state)` and `exchange: AUTOMATION_EXCHANGE_CAPABILITIES`.
- **Profile-derived, not caller-supplied.** `buy_automation` reads the kind and optional `linkedId` only; the cost, maintenance, kW, saved hours and min scale in its reply come from `AUTOMATION_ASSET_PROFILES[kind]`. No cost argument exists on the schema.

## Entity-specific checks from the prompt

- `AUTOMATION_ASSET_KINDS`/`AUTOMATION_ASSET_PROFILES` load `irrigation_controller`: yes.
- `MAX_AUTOMATION_ASSETS = 20`: yes.
- `scaleFor` counts head/acres from persisted state: yes (filtered by the pivot marker on the acres path - see Stage 2, IC-M3).
- `get_automation_status` exposes condition, due service and load: yes.
- Every number is profile-derived: yes.

## Findings

None for this stage.
