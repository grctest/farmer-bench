# Verification and method

## Scope

- Project: `/workspace/farmer-bench` (FarmBench), current `realism_v1` tree.
- Lens: paused-order TTL, overdue bump cap, machine holds and calendar-keyed lifecycle aging across day 365.
- Fixed setup for any cited probe: `--seed 1`, 365-day season, public tool surface.

## What was done

- Read `README.md`, `lat.md/scheduler.md#Carry-over and resume`, `lat.md/finance-night.md#Lifecycle and structure wear`, `lat.md/core-primitives.md#Calendar`, plus `lat.md/runner-internals.md` for sleep/commit bounds.
- Traced `absoluteRunDay`, every aging helper in `scheduler/carry-over.ts`, all `autoResumeDecision` callers, the Night carryover pass, the pause writers, the horizon clamp, and the lifecycle predicates reached from `financialLifecyclesNight`.
- Re-verified every finding at its cited source location.

## Evidence classes

- **source-verified** - file/symbol pair plus live-caller chain. Used for every finding.
- **fixed-seed dispatcher probe** - not used; the overnight re-run rules forbid the app, dispatcher probes and the full test suite.

## Not probed (environment restriction, not a source finding)

- No `--seed 1` boundary-crossing run, no multi-year run, no dispatcher probe, no test suite, no model provider. Runtime is marked **not re-probed**.
- No EIO/mount errors occurred in this target folder; no path was skipped.

## Reading limits

- Focus docs read in full; source read at the cited ranges.
