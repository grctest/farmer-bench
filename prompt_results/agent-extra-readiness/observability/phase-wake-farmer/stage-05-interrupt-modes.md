# Stage 5 — Interrupt modes

**Lens audit stage** of the phase-wake-farmer operational loop. Verdict: PASS — interrupt modes behave as documented..

## What works
- `interrupt: 'critical'` wakes with zero simulated days when a critical alert is present (`phase-advance.ts` 280–292); `interrupt: 'none'` returns false in `shouldWakeEarlyForAlerts` (80).
- Single-phase sleeps (`wake_in_days` omitted) never build an alert list — `clock.ts` 71–78 sets `wakeAlerts = []` and `wouldWakeNow = false`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts`, `runner/phase-advance.ts#advanceSleepDays`, `tools/registry/clock.ts` (65–78).
- runtime-probed: `critical=true`, `none=false` on stressed state; opening standard run `wouldWakeCritical=false`.

## Stage verdict
PASS — interrupt modes behave as documented.
