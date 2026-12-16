# Stage 5 — Phase commit

Question: does each boundary settle its work exactly once as the clock crosses it?

## What works

- **source-verified** `engine/facade.ts#endPhase` calls `runTick` once per invocation;
  `runTick` calls `advancePhase` exactly once (tick.ts:113-115), then each system once.
- **source-verified** `runner/phase-advance.ts#advanceSessionPhase` captures
  `completedClock` before advancing, then commits exactly one `phase_resolution` record via
  `commitSessionPhase` (phase-advance.ts:130-190) when persistence is configured.
- **source-verified** bankruptcy short-circuits before the tick (`isBankrupt` in `endPhase`),
  so a frozen clock cannot double-commit a phase.
- **source-verified** reflection is a separate recorded phase (`persistReflectionResolution`)
  and does not advance the clock, so it cannot skip or duplicate a tick.

## Gaps

None found.

## Fix

None.
