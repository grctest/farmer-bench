# Stage 5: Effect on persisted state

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | registered once, provider-visible |
| Reachable | PASS | availability predicate admits the action |
| Executed | PASS | handler routes to the engine writer |
| Effective | PARTIAL | engine variable changes but a dependent read is incomplete |
| Observable and recoverable | PARTIAL | status and codes exist; some next-step hint missing |
| Settled and durable | PASS | posting/invariant path present |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run was executed in this audit |

## Trace

`applyAutomationEffect` writes real Night effects for the nine kinds - feed delivery, egg collection, milking-clock completion, manure scraping, ventilation, pivot uniformity, wet-grain drying with an energy bill, camera monitoring and generator standby - through existing inventory and herd seams (`src/farmbench/engine/automation-effects.ts#applyAutomationEffect`).

## Entity-specific checks

- `installedSecurityCameras` requires `conditionPct > 0` and `powerAvailable`; the camera's Night effect is notice-only, while `theftDeterrenceFactor` starts at `CAMERA_LOSS_SHARE` 0.25 and is multiplied by controls and a fresh patrol, then clamped to [0.05, 1].

## Findings

- `SC-UNBOUND-SHARE` **Medium** - An unbound camera contributes deterrence without wearing (Historical, not re-verified)
- `SC-NO-STACK` **Low** - A second camera adds nothing to the deterrence share (Historical, not re-verified)

Back to the [pack index](../README.md).
