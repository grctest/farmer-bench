# Stage 5 — Interrupt modes

## Question

Confirm `interrupt: critical` wakes for critical alerts while `interrupt: none` never wakes, and that single-phase sleeps are unchanged.

## Intended contract (docs)

`lat.md/runner-internals.md#Phase control and reflection` and the `end_phase` tool description say `interrupt=critical|none` controls early wake and that single-phase sleeps are unchanged. `src/farmbench/engine/realism/zone-observation.ts` documents `WakeInterrupt = 'critical' | 'none'` with "`none` never wakes; single-phase sleeps never consult this helper."

## What works

- Mode parsing is live in two places that agree: `src/farmbench/runner/phase-controller.ts#parseSleepRequest:53-70` maps any non-`'none'` value to `'critical'` and returns `null` for `wake_in_days <= 1`; `src/farmbench/tools/registry/clock.ts#clockToolEntries:36-67` validates the same bounds (1-30) and rejects unknown interrupt strings with `VALIDATION_ERROR`.
- Probe on the **same critical zone state**:
  - `interrupt: 'critical'`: `wouldWakeNow: true`, `simulatedDays: 0`, `wakeReason: critical_alert`, clock stayed y0 d1 ticks 0.
  - `interrupt: 'none'`: `wouldWakeNow: false`, `simulatedDays: 5`, `wakeReason: completed`, clock advanced to y0 d6 ticks 20 — even though `wakeTriggers` still listed the critical alert. `shouldWakeEarlyForAlerts(alerts,'none')` returned `false` directly.
- Warn-only noise does not trip `critical`: zone `pestLevel: 0.5` → `criticalWakeAlerts []`, `wouldWakeNow: false`, `simulatedDays: 5`, `completed`.
- Single-phase sleep: `invokeTool(session,'end_phase',{})` returned `code OK` with `phase/day` and **no** `sleep` field, confirming the unchanged path (parseSleepRequest returned `null`).

## What is broken or missing for an AI agent

- `interrupt` semantics are not surfaced in the observation or quiet hint: an agent has no feed-forward telling it whether a critical alert currently exists before it commits to a 30-day sleep, beyond the `wouldWakeNow` preview on the call itself. A wasted call is cheap but the 0-day wake is silent in the clock fields (finding F4).
- Because a critical zone alert is permanent (finding F2), `interrupt:'critical'` becomes unusable forever: three consecutive probes returned `simulatedDays: 0` with the same alert id and the clock never moved. The agent's only escape is to silently switch to `interrupt:'none'`, which contradicts the goal of waking only for genuine criticals.

## Fix

1. Publish `criticalWakeAlerts(state).map(id)` (or a boolean `criticalWakePending`) in `buildObservation` so the agent can pick an interrupt mode informedly.
2. Resolve the permanent-alert dead end (finding F2) so `critical` remains usable after a wake; alternatively, suppress re-wake on an identical alert id until the underlying truth changes.

## Evidence citations

`src/farmbench/runner/phase-controller.ts#parseSleepRequest:53-70`; `src/farmbench/tools/registry/clock.ts#clockToolEntries:36-78`; `src/farmbench/engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts:72-83`; `src/farmbench/runner/phase-advance.ts#advanceSleepDays:280-336`; probes `wake.ts` (`CRIT_interrupt_critical`, `CRIT_interrupt_none`, `WARN_interrupt_critical`, `SINGLE_PHASE`), `withdrawal-mirror.ts` (`WITHDRAWAL_critical` 0 days vs `WITHDRAWAL_none` 4 days) and `repeat.ts` (three 0-day wakes).
