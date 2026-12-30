# 04 — Wake decision

Question: is `shouldWakeEarlyForAlerts` consulted by the live sleep path rather than only published?

Evidence class: `source-verified` + `runtime-probed` (seed 1, `/tmp/pw_probes/p04-sleep.ts`).

## Live-caller chain

`src/farmbench/engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts` is called from two live places:

1. `src/farmbench/tools/registry/clock.ts#clockToolEntries` line 78 — computes the advisory `wouldWakeNow` in the `end_phase` result.
2. `src/farmbench/runner/phase-advance.ts#advanceSleepDays` lines 294 (before stepping) and 336 (after each morning) — actually decides whether to stop.
   - `advanceSleepDays` is called from `src/farmbench/runner/dispatcher.ts:1695` inside the `end_phase` OK branch, which is reached from `invokeTool`.
   - `parseSleepRequest` (`phase-controller.ts:41`) gates entry; it returns `null` for single-phase sleeps so those never consult wake alerts.

The decision itself is re-derived from state in the dispatcher path; the tool's preview is advisory and not trusted.

## Probe result (seed 1)

| Scenario | `wake_in_days` | outcome |
|---|---|---|
| Quiet state | 2 | `simulatedDays: 2`, `wakeReason: { reason: 'completed' }`, clock day 3 morning, 8 ticks |
| Real `manage_livestock treat` (withdrawal active) | 7 critical | `wouldWakeNow: true`, `simulatedDays: 0`, `wakeReason: { reason: 'critical_alert', alertIds: ['WITHDRAWAL_ACTIVE:H-001'] }`, clock unchanged at day 1 morning |
| Injected critical zone stress (0.85) | 7 critical | `simulatedDays: 0`, `wakeReason: { reason: 'critical_alert', alertIds: ['ZONE_STRESS_ALERT:F-001:Z-01'] }`, `wakeTriggers` lists the critical alert |
| Warn-only zone stress (0.5) | 2 critical | `simulatedDays: 2`, `wakeReason: { reason: 'completed' }` (no wake for warn noise) |
| Single-phase call (no wake args) on a critical state | — | no `sleep` block, clock advanced one phase only |

The real-tool withdrawal path is the most important: the agent's own `manage_livestock` call created a genuine critical alert and the live sleep path woke immediately from it.

## Ordering note (source-verified)

`advanceSleepDays` evaluates the wake predicate before the first step and at each morning boundary (`phase-advance.ts:291-341`); an alert that appears mid-day is picked up at the next morning check. This matches the documented "counts each morning as a simulated day" contract and is not a defect, but it does mean an alert that rises and clears within a single day is never surfaced.

## Verdict

**PASS.** The published helper is the live decision path, and the seeded probe shows it shortens a requested 7-day sleep to 0 days for a real critical alert while leaving warn-level noise asleep.

