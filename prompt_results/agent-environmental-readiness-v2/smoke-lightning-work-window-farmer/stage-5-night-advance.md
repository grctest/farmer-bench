# Stage 5 — Night advance

**Verdict: Functional.**

## Design intent

`lat.md/cli-and-operations.md#Command surface` expects the window and alerts to advance each night so restrictions track the season.

## What works

- [source-verified] `advanceWorkWindowNight` (`engine/work-windows.ts:106-121`) caches the **upcoming** day (day+1) and rolls year 365 -> year+1/day 1, because `runTick` advances the clock before systems run.
- [source-verified] `enableWorkWindows` seeds today from the run seed (`:85-99`), so the first morning matches nightly refreshes; alerts re-derive from the cached day each read.

## What is broken or missing for the agent

- None. The stale line-number citations shifted but behavior is intact.

## How to fix

- No fix required; keep the cached seam optional and seeded.

## Renewal (current source)

Stage is fully functional: `advanceWorkWindowNight` (`work-windows.ts:106-121`) caches the upcoming day+1 verdict and rolls year 365 → next year/day 1, and `enableWorkWindows` seeds today from the run seed. No current-source finding remains.
