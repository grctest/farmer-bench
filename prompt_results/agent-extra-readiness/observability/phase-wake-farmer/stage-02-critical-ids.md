# Stage 2 — Critical ids

**Lens audit stage** of the phase-wake-farmer operational loop. Verdict: PASS — critical ids derive from the wake filter and reach wake output..

## What works
- `src/farmbench/runner/phase-controller.ts#criticalAlertIds` (73–74) returns `criticalWakeAlerts(state).map(a => a.id)`.
- Live callers: `runner/phase-advance.ts#advanceSleepDays` (290, 332) include the ids in `wakeReason.alertIds`.

## What is broken / missing for an AI agent
- No defect found at this stage against the current source.

## How to fix
- No change required; preserve the current behavior.

## Evidence
- source-verified: `runner/phase-controller.ts#criticalAlertIds` -> `runner/phase-advance.ts#advanceSleepDays` (live caller).
- runtime-probed: synthetic critical zone stress produced `criticalIds: ["ZONE_STRESS_ALERT:F-001:Z-STRESS"]`.

## Stage verdict
PASS — critical ids derive from the wake filter and reach wake output.
