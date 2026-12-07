# Stage 5 - Deterrence math

Goal: verify `theftDeterrenceFactor` combines serviced/powered cameras,
control condition and persistence, power availability and patrol recency
exactly once; test the floor and outage behavior.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Status field and theft path |
| Reachable | Pass | Always computed |
| Executed | Pass | `theftDeterrenceFactor` (`farm-security.ts:469-503`) |
| Effective | Partial | Cameras, controls, power and exposure apply; patrol does not in the theft path |
| Observable/recoverable | Partial | Status and theft use different inputs |
| Settled/durable | N/A | Pure function |
| Repeatable/economical | Partial | Floor 0.05 |

## Trace

- Camera term: `installedSecurityCameras(state) > 0 ? CAMERA_LOSS_SHARE : 1`
  (`:473`); `installedSecurityCameras` filters condition > 0 and power
  (`automation-assets.ts:296-303`).
- Control term: per control, skip if unknown, negative elapsed, elapsed >
  persistence, condition <= 0, or powered and no power; multiply by
  `1 - coverage * condition/100` (`:476-492`).
- Patrol term: only when `siteId` is defined and the site stamp is within 7
  days, multiply by 0.9 (`:493-500`).
- Exposure term: `theftExposureFactor` from failed fence/gate, capped at 2x
  (`:86-95`, `:501`).
- Floor/ceiling: `max(0.05, min(1, rounded))` (`:502`).
- Source symbols: `#theftDeterrenceFactor`, `#theftExposureFactor`,
  `src/farmbench/engine/power-system.ts#powerAvailable`,
  `src/farmbench/engine/automation-assets.ts#installedSecurityCameras`.
- Evidence class: source-verified.

## Notes

- The doc comment (`:466-468`) claims a farm-wide patrol fallback when no
  site is passed, but the code returns `false` for `patrolFresh` in that case
  (`:498-499`). The comment and the behavior disagree; the theft path uses
  the no-site form. See S1.
