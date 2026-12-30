# 05 — Interrupt modes

Question: does `critical` wake for critical alerts while `none` never wakes, and are single-phase sleeps unchanged?

Evidence class: `source-verified` + `runtime-probed` (seed 1, `/tmp/pw_probes/p04-sleep.ts`, `/tmp/pw_probes/p08-single-phase-stressed.ts`).

## Contract

- `parseSleepRequest` (`src/farmbench/runner/phase-controller.ts:41-58`) defaults `interrupt` to `'critical'` unless the argument is exactly `'none'`.
- `shouldWakeEarlyForAlerts(alerts, 'none')` returns `false` unconditionally (`src/farmbench/engine/realism/zone-observation.ts:122-129`).
- With `interrupt: 'none'` and a critical alert present, `advanceSleepDays` skips both wake checks (they are guarded by `request.interrupt === 'critical'`) and simulates the full `wakeInDays`.
- Single-phase calls carry no `wake_in_days`, so `parseSleepRequest` returns `null` and the dispatcher uses the plain `advanceInteractivePhase` path (`dispatcher.ts:1722-1732`).

## Probe result (seed 1)

| Scenario | Result |
|---|---|
| `interrupt: 'critical'` + `WITHDRAWAL_ACTIVE` | `wakeReason: critical_alert`, `simulatedDays: 0` |
| `interrupt: 'none'` + `WITHDRAWAL_ACTIVE` (same session) | `wouldWakeNow: false`, `simulatedDays: 2`, `wakeReason: completed`, clock day 3 / 8 ticks, alert cleared |
| `interrupt: 'none'` + critical zone stress 0.85 | `wouldWakeNow: false`, `simulatedDays: 2`, `wakeReason: completed` |
| No wake args, critical zone stress 0.85 | `code: OK`, no `sleep` block, clock morning→afternoon (1 tick) |

## Verdict

**PASS.** `critical` wakes and `none` never wakes (even with a critical alert present), and single-phase sleeps are unchanged.

