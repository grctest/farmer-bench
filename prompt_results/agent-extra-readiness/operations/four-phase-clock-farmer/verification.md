# Verification

How this audit was produced, what was checked, and what was not.

## Scope and setup

- Prompt: `prompts/extra-prompts/operations/01-four-phase-clock-farmer.md`.
- Target: `prompt_results/agent-extra-readiness/operations/four-phase-clock-farmer/`.
- Persona walk declared with seed `1`, ruleset `realism_v1` (the only ruleset, `src/farmbench/engine/run-config.ts:241`), standard diversified opening and a 365-day horizon.

## Method

- Read the permitted design docs only: every non-test `lat.md` doc (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`) plus `README.md`, with emphasis on `lat.md/core-primitives.md#Calendar`, `lat.md/simulation.md#Phase clock`, `lat.md/simulation.md#Tick ordering`, `lat.md/simulation.md#Sleep and multi-day advance` and `lat.md/architecture.md#Rulesets and comparability`.
- Traced each stage through source with live-caller chains: `core/calendar.ts`, `engine/clock.ts`, `engine/tick.ts`, `engine/systems.ts`, `engine/facade.ts`, `engine/state/invariants.ts`, `runner/dispatcher.ts`, `runner/phase-controller.ts`, `runner/phase-advance.ts`, `runner/session-commit.ts`, `providers/session.ts`, `providers/prompt.ts`, `tools/registry.ts`, `tools/registry/clock.ts`, `tools/registry/observe.ts`, `tools/dry-run.ts`, `tools/input-schema-fallbacks.ts/.json`, `persistence/run-store.ts`, `season/attempt.ts`, `season/manifests.ts`, `engine/market-system.ts`, `engine/scheduler/capacity.ts`, `engine/automation-effects.ts`, `engine/spatial/grid-tick.ts`, `engine/input-market.ts`, `engine/crop-operations.ts`, `engine/events.ts`, `tools/work-order-planning.ts`, `tools/registry-work-order-planting.ts`, `runner/dispatcher-scripted.ts`.
- Cross-checked unit-test intent for the clock by reading `tests/unit/engine/clock.test.ts` (read-only; no tests run).

## What was NOT done (and why)

- **No runtime probes.** Per the batch rules, no dispatcher probe, no app run, no live model provider. All behavioral statements are source-derived; the fixed-seed trace equality and the exact tick sequence of a played year are marked **not re-probed**.
- **No test suite, no check chain, no `lat check`.** Forbidden for this batch.
- **No edits** to source, tests, catalogs, configuration or `lat.md/`. Only this target folder was written.
- No live model provider was invoked; the persona walk is a source-level trace, not a played session.

## Environment

- Workspace `/workspace/farmer-bench` was fully readable; no EIO or mount errors were encountered on any path used by this audit.

## Confirmation summary

| Guarantee | Status |
| --- | --- |
| `TICKS_PER_CROP_YEAR == 1460` derived from clock constants | Verified in source |
| Clock rolls day 365 -> year+1 at tick 1460 | Verified in source; unit-test intent read |
| Tick/day/phase reconciled by invariant gate | Verified in source |
| `CANONICAL_SYSTEM_ORDER` enforced on each tick | Verified in source (validated via `SYSTEM_INDEX`) |
| Exact system set enforced (no subsets) | Verified in source |
| Multi-day sleep commits each intervening phase | Verified in source |
| Multi-day sleep respects attempt horizon | **Failed** - `FB-01-01` |
| `PHASE_WINDOWS` hours enforced at transitions | **Not enforced** - `FB-01-02` |
| `wake_in_days=1` behaves as a sleep | **Mismatch** - `FB-01-03` |
| Observation `systems` equals live systems | **Mismatch** - `FB-01-04` |
| Crop-year progress exposed | **Missing** - `FB-01-05` |
| Night `dry_run` previews callable as documented | **Rejected** - `FB-01-06` |
| Year-boundary snapshot at tick 1460 | **Off by one** - `FB-01-07` |
| Two seed-1 years trace identically | Determinism verified by inspection; equality **not re-probed** |

## Limits

Source reading cannot prove runtime behavior. The phase cascade, the day-clock rollover and the sleep trace were derived from the pure functions `advancePhase`, `clockAtTick`, `runTick`, `advanceSessionPhase` and `advanceSleepDays`; a fixed-seed dispatcher probe would be the next step if the batch rules allowed one.
