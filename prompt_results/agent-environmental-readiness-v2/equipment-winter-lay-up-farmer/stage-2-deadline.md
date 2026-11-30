# Stage 2 — Deadline (winter-lay-up farmer)

Verdict: **Works, but the countdown is not published** (`F-03` family).

## What works

- **[S]** `machinery.ts#isFreezingSeason:1248` is the real temperature/calendar threshold used by the Night lay-up pass (`machinery-system.ts:1582-1590`): in `realism_v1` lay-up proceeds only on a freezing day; in `standard` it waits for `layUpRequested`.
- **[S]** `lat.md/season-workflows.md` fixes the horizon at 365 days, so the deadline falls inside the run.

## What is broken / missing for an AI agent

- **[S]** `daysUntilFreezingSeason` appears only in the tool's dry-run preview (`machinery-logistics.ts:1223`) and is ignored when actually laying up (`F-03`). An agent cannot schedule storage from the ordinary status tool.

## Fix

Publish the countdown in `get_machinery_status` and let the real handler consume the caller's `daysUntilFreeze` as a planning assertion.

## Evidence

[S] `src/farmbench/engine/machinery.ts:1248`, `src/farmbench/engine/machinery-system.ts:1582-1590`, `src/farmbench/tools/registry/machinery-logistics.ts:1223`, `lat.md/season-workflows.md`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works, countdown not published (`F-05` family)** against current source: stage 'Deadline'. Governing symbols re-verified in `src/`: `COLD_WEAR_MULTIPLIER`, `sellAutomationAsset`, `workWindowGateForOrder`. Leading caveat: [High] `applyMachineLayUp` is still private and the six-night cold-loss cap remains.
