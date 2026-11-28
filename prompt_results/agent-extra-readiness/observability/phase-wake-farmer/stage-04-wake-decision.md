# Stage 4 — Wake decision

**Lens audit stage** of the phase-wake-farmer operational loop. Verdict: PASS — wake helper is consulted, not merely published..

## What works
- `shouldWakeEarlyForAlerts` (`realism/zone-observation.ts` 76–87) is consulted by the live sleep path in `runner/phase-advance.ts#advanceSleepDays` (282 and 324), both at sleep entry and after each simulated morning.
- The clock tool previews the same decision (`clock.ts` 71–78) as `wouldWakeNow` with `wakeTriggers`.
- The helpers are re-exported from `observe-alerts.ts` (2373–2383) so older importers keep working.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `runner/phase-advance.ts#advanceSleepDays`, `tools/registry/clock.ts`, `engine/realism/zone-observation.ts#shouldWakeEarlyForAlerts`.
- runtime-probed: synthetic critical stress -> `shouldWakeEarlyForAlerts(...,'critical') = true`, `none = false`; standard seed 1 (no zones) -> false for both.

## Stage verdict
PASS — wake helper is consulted, not merely published.
