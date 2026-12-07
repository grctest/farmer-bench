# Stage 1 — Tool exposure

Is the sleep tool registered, routed by the dispatcher and callable from a fixed-seed run?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `end_phase`/sleep with `wake_in_days` + `interrupt` (phase-controller.ts:53-70) |
| Reachable | Pass | dispatcher handles sleep (dispatcher.ts:1549-1572) |
| Executed | Not re-probed | no probe authorized |
| Effective | Pass (source) | `advanceSleepDays` advances the clock |
| Observable/recoverable | Pass | sleep result includes days, wake reason, quietDay |
| Settled/durable | Pass | each simulated phase committed (phase-advance.ts:290-292) |
| Repeatable/economical | Pass | horizon-clamped |

- Horizon clamp: `clampSleepToHorizon` (dispatcher.ts:821-824, 1549).
- Source symbol: `src/farmbench/runner/dispatcher.ts` (sleep handling).
- Evidence class: source-verified.
