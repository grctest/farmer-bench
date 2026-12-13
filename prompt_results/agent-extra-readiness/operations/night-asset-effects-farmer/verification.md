# Verification

## What was done

- Read `lat.md/scheduler.md#Capital automation`, `lat.md/scheduler.md#Standing night automations`, `lat.md/land-water.md#Farm utilities` and the root `README.md`.
- Read `engine/automation-profiles.ts`, `engine/automation-assets.ts`, `engine/automation-effects.ts`, the Night pass in `engine/automation.ts`, and the power gate in `engine/power-system.ts`.
- Traced `applyAutomationEffect` -> `executeAutomationAsset` -> `runNightAutomations` -> `createSchedulerSystem`, and `useAutomationAsset`/`serviceAutomationAsset`/`powerAvailable` to all their callers.
- Checked the agent-facing status tools `get_automation_status` and `get_power_status`.

## What was not done (batch rules)

- No dispatcher or `--seed 1` runtime probe; no app run; no live model provider. Runtime behaviour is **not re-probed**.
- No full test suite or check chain was executed.
- No source, test, catalog, config or `lat.md` file was modified; writes are confined to this target folder.

## Environment

- No mount EIO was observed on the paths read for this prompt.

## Confidence

High on the once-per-night wear argument and the power/service gates; the findings are readout/economics details whose practical impact is small without a live probe.
