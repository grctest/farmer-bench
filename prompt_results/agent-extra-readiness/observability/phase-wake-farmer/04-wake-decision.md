# Stage 4 - Wake decision

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `shouldWakeEarlyForAlerts` is consulted by the live sleep path, not just published: `src/farmbench/runner/phase-advance.ts#advanceSleepDays` checks it before stepping (phase-advance.ts:292-305) and at each morning (331-347), and `advanceInteractivePhase` uses the same path (phase-advance.ts:336).
- The clock tool preview calls it too (`src/farmbench/tools/registry/clock.ts`, clock.ts:78), so the preview and the transition share one decision.
- `interrupt: 'none'` returns false immediately (zone-observation.ts:98), and single-phase requests never reach the helper (`parseSleepRequest` returns null for wake <= 1, phase-controller.ts:45-52; `advanceSleepDays` is only called for multi-day).
- An immediate critical alert returns `simulatedDays: 0` with the run unchanged (phase-advance.ts:292-305) - committed phases are not rolled back.

## What is broken or missing

- The wake decision sees only zone alerts (stage 3), so the helper's name and the `critical` mode promise more than it delivers.
- There is no wake budget: if a herd is in permanent withdrawal, every requested multi-day sleep returns after one day, which can trap an agent in repeated short sleeps.

## Fix

- Document the narrow wake set in the schema, and add an optional `ignoreAlertIds` to the sleep request so a known persistent condition does not defeat a planned sleep.
