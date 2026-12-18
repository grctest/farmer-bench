# Stage 8 — Evidence and settlement

**Question:** does a fixed-seed 365-day year show one effect and one wear charge per night in settled state?

**Evidence:** source-verified. **A fixed-seed `--seed 1` dispatcher/script probe was NOT run in this pass**, as required by the operator; runtime behaviour was not re-probed. Conclusions below are static.

## What works (static)

- **Once per Night scheduling.** `systems.ts#createStandardSystems` always includes `scheduler`; `scheduler/index.ts#createSchedulerSystem.run` calls `runNightAutomations` only when `completedClock.phase === 'night'` (`:2307-2314`). `tick.ts#runTick` advances the clock once per phase and runs each system once in `CANONICAL_SYSTEM_ORDER`. A 365-day season therefore gives 365 Night settlement opportunities, one `runNightAutomations` call each.
- **Persisted per-Night log.** `runNightAutomations` writes `extendedSystems.lastAutomationNight = { yearIndex, day, executions }` (`:862-874`); each execution carries `ruleId`, `kind`, `applied`, `reason`, and optional enabling/activation/field ids. `scheduler/index.ts` mirrors these into `AUTOMATION_EXECUTED` notices. `get_power_status` publishes the log as `lastNightExecutions`; `observe-views.ts#projectAutomationView` publishes it as `lastNight` plus each asset's `lastRun { applied, reason }`. `invariants-extra.ts:2912-2951` validates the log shape, including enabling-tool references.
- **Persisted wear and cost.** Condition lives in `extendedSystems.automationAssets.assets`; annual maintenance (`chargeAutomationAnnualMaintenance`), still-required labour (`chargeAutomationLabourNight`), generator fuel (`advancePowerNight`) and dryer fuel all post balanced ledger entries with recomputed `finance.cashCents`. Real effects settle into inventory, herd, field or storage state as described in `06-night-effect.md`.
- **Settlement consumers are live.** `water-rights.ts#pivotUniformityFactor` reads `field.pivotUniformityPct`; `farm-security.ts#theftDeterrenceFactor` → `transfers-night.ts#theftNight` reads powered/serviced cameras; `livestock.ts#collect` reads the robotic-milker gate. The effects are not advisory-only records.

## What is broken / missing for an agent

- **No explicit wear counter.** There is no `nightsUsed`/`lastWornDay` on `AutomationAssetState`, and `lastAutomationNight.executions` records `applied` (didWork), not a wear charge. "One effect and one wear charge per night" can only be inferred by diffing `conditionPct` across consecutive nights — not read from a single settled record.
- **Notice-only wear pollutes the evidence.** A powered camera shows an applied execution and one condition point lost with no state-changing effect, so the settled log appears to show a wear without a real effect.
- **No runtime re-probe.** The "one per night" claim rests on static control flow (`wornAssets`, one Night call per tick); it was not confirmed by a `--seed 1` run in this pass.

## Fix

- Persist `nightsUsed` and `lastWornDay`/`lastWornYearIndex` in `AutomationAssetState`, increment in `useAutomationAsset` with a per-night guard, and add `wearCharged` and `conditionAfter` to `AutomationExecution`. Surface all three through `get_power_status.lastNightExecutions` and `projectAutomationView.lastNight`.
- After the F1 fix, assert (source and committed artifact) that a night-effects asset loses at most one condition point per Night and a notice-only asset loses none.
