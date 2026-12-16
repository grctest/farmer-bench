# Stage 4 — Phase advance

Question: can the agent still advance out of Night when the gate is active?

## What works

- **source-verified** the Night gate excludes `end_phase` and `end_day` by name
  (dispatcher.ts:1250-1255), so a Night session can always tick forward.
- **source-verified** `end_phase` during Night goes through `advanceSessionPhase` →
  `facade.endPhase` → `runTick`, which advances Night to morning and commits the phase
  resolution (phase-advance.ts:130-190).
- **source-verified** the horizon guard refuses `end_phase` at the final absolute day with
  `LIMIT_REACHED` (dispatcher.ts:1397-1425), so phase advance is bounded, not blocked.
- **source-verified** `end_day` during Night without reflection returns `NOT_IN_REFLECTION`
  (dispatcher.ts:1428-1450), which is the documented rule, not a Night-gate failure.

## Gaps

None found.

## Fix

None.
