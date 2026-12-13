# Stage 1 - Tool exposure

## Contract

The sleep tool must be registered, routed and callable in a fixed-seed run
(`lat.md/runner-internals.md#Phase control and reflection`).

## What works (source-verified)

- The multi-day sleep is requested through `end_phase`
  (`src/farmbench/tools/registry/clock.ts`, tool entry at lines 12-24):
  `wake_in_days=1-30`, `interrupt=critical|none`. It is declared `phase: '*'`
  and is part of `clockToolEntries`, assembled into the registry like every
  other domain group (`tools/registry.ts`).
- The tool validates `wake_in_days` (1-30 integer) and `interrupt`
  (`critical|none`) before returning a preview
  (`tools/registry/clock.ts:28-90`).
- The dispatcher re-derives the request with
  `runner/phase-controller.ts#parseSleepRequest` (53-70) and executes
  `runner/phase-advance.ts#advanceSleepDays` (294-382), so the tool envelope is
  never trusted for the clock movement.
- The preview (`wouldWakeNow`, `wakeTriggers`) is computed from the same
  helpers as the executed path (`clock.ts:66-78`;
  `phase-advance.ts:299-312,338-355`).

## What is broken or missing

- `end_phase`'s description promises an early wake controlled by
  `interrupt`, but does not say *which* alerts are wake-worthy
  (`clock.ts:21-23`); the narrow filter is only visible in source (Stage 3).

## Evidence

| Claim | Source |
| --- | --- |
| Tool registered | `tools/registry/clock.ts:12-24` |
| Validation and preview | `tools/registry/clock.ts:28-90` |
| Dispatcher re-derivation | `runner/phase-controller.ts:53-70`; `runner/phase-advance.ts:294-382` |

Runtime callability: **not re-probed**.
