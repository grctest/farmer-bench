# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show one effect and one wear charge per night in settled state?

## What works

- **source-verified** `lastAutomationNight` persists the Night's executions (`ruleId`, `kind`, `applied`, `reason`) into `extendedSystems` (automation.ts:850-870), and the asset condition is persisted, so a run's evidence shows both the effect record and the wear.
- **source-verified** the Night pass is called once per Night from the scheduler system, so the 365-day run gives 365 opportunities, each with a single `runNightAutomations` call.
- **source-verified** condition alerts and service costs are published to the observation.

## Gaps

- There is no per-asset usage counter, so "one wear per night" is only inferable by diffing condition between consecutive nights.
- Notice-only assets wear, so the settled evidence shows wear without a state-changing effect (stage 6).

## Fix

- Persist `lastWornDay`/`nightsUsed` per asset and add a test that runs two consecutive Nights and asserts exactly one point of condition loss and one effect per asset.
