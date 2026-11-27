# Stage 5 — Use

Question: does `useAutomationAsset` record use and charge wear once per night?

## Source-verified chain

`src/farmbench/engine/automation-assets.ts#useAutomationAsset:227-250` subtracts exactly one `conditionPct` point from the named asset and returns a new state; it does not consult the clock or a per-night ledger, so calling it twice directly charges twice. Once-per-Night is enforced by its caller:

- `src/farmbench/engine/automation.ts#executeAutomationAsset:117-140` calls `useAutomationAsset` only when `didWork` (effect state changed or a note outside `NO_OP_EFFECT_CODES`);
- `runNightAutomations:392` creates `const wornAssets = new Set<string>()`, adds each executed asset at `:573` and `:617`, and checks it at `:562` and `:589` so a second rule cannot wear the same asset twice;
- `executeAutomationAsset ← runNightAutomations ← createSchedulerSystem.run` (`scheduler/index.ts:1856-1863`) runs only on `phase === 'night'` in the canonical tick (`tick.ts#CANONICAL_SYSTEM_ORDER:26-43`).

## Runtime probe [runtime-probed]

`state.ts`: two **direct** calls produced condition 100→99→98 (helper is per-call, as designed). `state2.ts`: two **rules** bound to the same asset in one Night produced `asset_executed` then `asset_already_executed_tonight`, and condition 100→**99**. This is direct evidence that the live Night path charges wear once per asset per Night.

## What works / what is missing

Once-per-Night dedup is real and observable via the execution log. The defect is the *trigger*: `didWork` treats any non-no-op note as work, so a notice-only asset is worn (F2). Also, the `wornAssets` set dedups even when the second rule would have produced a *different* real effect on the same asset — documented behavior, but an agent cannot price two distinct jobs for one asset in one Night.

## Fix

Narrow `didWork` to `effect.state !== state` OR a note code in an explicit `REAL_WORK_EFFECT_CODES` set; move `AUTOMATION_SECURITY_MONITORED` and `AUTOMATION_GENERATOR_READY` into `NO_OP_EFFECT_CODES`. Add a test asserting camera/generator condition is unchanged after a Night tick.
