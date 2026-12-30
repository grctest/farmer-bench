# Stage 4 — Night execution and the advisory trap

## What was checked

- `runNightAutomations(state, clock, seed = 'farmbench', containment?)`
  (`automation.ts:565`) is called from `createSchedulerSystem`
  (`scheduler/index.ts:2324`) only when `completedClock.phase === 'night'`.
- Night order inside the function: `advanceInfrastructureNight` →
  `advanceDrainageNight` → `advanceWasteInspectionNight` →
  `chargeAutomationAnnualMaintenance` → `chargeAutomationLabourNight` →
  enabled rules loop → unbound-asset loop → protected structures →
  `advancePowerNight` → `lastAutomationNight` log.
- For a non-irrigation rule (`security`):
  1. `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)`
     finds a serviced camera only if `conditionPct > 0`.
  2. If undefined: records `{applied: false, reason: 'no_execution_seam'}` and
     appends `AUTOMATION_RULE_ADVISORY` naming `buy_automation` /
     `service_automation` / `set_automation` as appropriate.
  3. If `!powerAvailable(next) || !automationLoadWithinBackup(next)`: records
     `{applied: false, reason: 'power_unavailable'}` and emits one
     `POWER_UNAVAILABLE` notice per Night with `enablingTool: 'refuel_generator'`.
  4. Otherwise `executeAutomationAsset` → `applyAutomationEffect` (notice-only
     for the camera) → `applyAssetEffect` (notice `AUTOMATION_SECURITY_MONITORED`)
     → `useAutomationAsset` (wear 1) when `didWork`.
- `executeAutomationAsset` (`automation.ts:228`) computes `didWork` as
  `effect.state !== state` or a non-no-op note. For the camera, the note code
  `AUTOMATION_SECURITY_MONITORED` is in `NO_OP_EFFECT_CODES` **but** the
  condition `(note.code === 'AUTOMATION_SECURITY_MONITORED' && monitoredCamera)`
  makes `didWork` true whenever the camera is powered, so the camera wears once
  per powered, bound Night.
- Advisory rules are never counted as working: `applied` is `false` and the
  scheduler only writes an `AUTOMATION_EXECUTED` notice
  (`scheduler/index.ts:2333`) with the reason.
- Nuance for "change no state": the camera/asset state is unchanged on the
  advisory path, but the Night pass still writes the execution log and notice
  (`extendedSystems.lastAutomationNight` and `state.notices`), and the other
  Night passes (maintenance, infrastructure, etc.) may still mutate unrelated
  state. No camera-driven mutation happens.
- An unbound asset is recorded as `{applied: false, reason: 'no_enabled_rule'}`
  in the unbound-asset loop (`automation.ts:842-858`).

## Trace

| Step | Detail |
|---|---|
| Public tool / action | none directly; Night tick entry `runNightAutomations` |
| Provider schema | n/a |
| Availability | `completedClock.phase === 'night'` |
| Handler | `createSchedulerSystem` → `runNightAutomations` |
| Engine mutation | notices, lastAutomationNight, condition wear when `didWork` |
| Scheduler / Night caller | `scheduler/index.ts:2324` (scheduler system at Night) |
| Persisted state | `extendedSystems.lastAutomationNight`, `extendedSystems.automationAssets.assets[].conditionPct`, `notices[]` |
| Invariants | condition 0..100 in `assertLeverageState` |
| Observation / alert | `AUTOMATION_EXECUTED`, `AUTOMATION_RULE_ADVISORY`, `POWER_UNAVAILABLE` notices; `projectAutomationView.lastRun` |
| Ledger / NAV | none at this stage |
| Exact source symbol | `runNightAutomations` (`automation.ts:565`), `executeAutomationAsset` (`:228`) |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| Default seed `'farmbench'` | `automation.ts:565` | source-verified |
| Runs only at Night | `scheduler/index.ts:2325-2331` | source-verified |
| `no_execution_seam` + advisory when no asset | `automation.ts:764-798` | source-verified |
| `power_unavailable` path | `automation.ts:798-826` | source-verified |
| Advisory `applied: false` | `automation.ts:766-770`, `:812` | source-verified |
| Wear exactly once per executed Night | `automation.ts:228-270`, `wornAssets` set | source-verified |
| Unbound asset → `no_enabled_rule` | `automation.ts:842-858` | source-verified |

## Outcome

**Fully functional** at the execution layer. Note the unbound-camera deters
caveat is recorded at stage 5/6 as SC-M1.

