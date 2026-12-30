# Stage 04 — Night execution and the advisory trap

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Scheduler runs Night automations in the `night` phase | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` → `runNightAutomations` | source-verified |
| Default seed is `'farmbench'` | `src/farmbench/engine/automation.ts#runNightAutomations(state, clock, seed = 'farmbench', ...)` | source-verified |
| Rule executes only when a serviced asset exists | `automation.ts#runNightAutomations` → `assetForRule` | source-verified |
| Worn-out asset is not returned by the binding | `automation-assets.ts#assetsForRuleKind` (filters `conditionPct > 0`) | source-verified |
| Missing asset emits `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` with no mutation | `automation.ts#runNightAutomations` | source-verified |
| Advisory-only rule is not counted as a working loop | execution `applied: false`, `reason: 'no_execution_seam'` | source-verified |
| Unpowered asset records `power_unavailable` and no effect | `automation.ts#runNightAutomations` (`powerAvailable`) | source-verified |
| Only one execution per asset per Night even when several rules bind it | `automation.ts#runNightAutomations` (`wornAssets` set) | source-verified |

## Complete trace

- Entry: `createSchedulerSystem` in `src/farmbench/engine/scheduler/index.ts` runs
  `runNightAutomations(state, completedClock, context.seed)` when
  `completedClock.phase === 'night'`.
- `runNightAutomations` first runs `advanceInfrastructureNight`,
  `advanceDrainageNight`, `advanceWasteInspectionNight`,
  `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight`.
- Then for each enabled rule of kind `overnight_work_continuation`:
  1. `assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)`.
  2. If `undefined` → push execution `{applied: false, reason:
     'no_execution_seam'}` and append `AUTOMATION_RULE_ADVISORY` notice (three
     variants: serviced-but-ambiguous, worn-out, no asset). `continue`.
  3. If `!powerAvailable(next) || !automationLoadWithinBackup(next)` → execution
     `{applied: false, reason: 'power_unavailable'}` + one `POWER_UNAVAILABLE`
     notice per Night. `continue`.
  4. `executeAutomationAsset(next, asset, clock, seed)`:
     - `applyAutomationEffect` runs the kind branch.
     - Notes are appended as `NOTICE-AUTO-EFFECT-<assetId>-<code>`.
     - `didWork` = state changed, or a non-no-op notice (`NO_OP_EFFECT_CODES`).
     - Only when `didWork` does `useAutomationAsset` wear condition by 1.
  5. Push execution with `reason: 'asset_executed:grain_dryer_controller:0.25h_hands_required'`.
- After the rule loop, a second loop walks installed assets that no rule bound →
  pushes `no_enabled_rule` (no execution). This is the authoritative rule layer:
  an unbound asset stays idle.
- The scheduler stamps `AUTOMATION_EXECUTED` notices for every execution entry
  (applied true or false), so advisory refusals are visible.
- `lastAutomationNight` is recorded on `extendedSystems` whenever executions is
  non-empty (`AUTOMATION_EXECUTED` + `get_power_status.lastNightExecutions`).

## Control-Night expectation (source-verified, not runtime-probed)

With no automation rule and no installed automation asset:
`chargeAutomationAnnualMaintenance` returns the input state (no due assets);
`chargeAutomationLabourNight` returns the input state (`assetCount === 0`);
the rule and asset loops produce zero executions; no `lastAutomationNight`
stamp is written. Other mandatory Night seams (infrastructure failure roll,
drainage, waste, power) are independent and can still mutate state; the
automation slice itself is a strict no-op.
