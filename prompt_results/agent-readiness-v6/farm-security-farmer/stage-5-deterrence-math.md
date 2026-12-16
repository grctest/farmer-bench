# Stage 5 — Deterrence math

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `theftDeterrenceFactor` combine serviced/powered cameras, control condition and persistence, power availability and patrol recency exactly once, with a floor and outage behaviour?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` (481), `src/farmbench/engine/automation-assets.ts#installedSecurityCameras`, `src/farmbench/engine/power-system.ts#powerAvailable` |
| Formula | start 0.25 with a serviced camera else 1; × (1 − coverage×condition) per unexpired, unbroken, powered control; × 0.9 if a patrol is within 7 days; × theftExposureFactor (failed fence +0.35, gate +0.2, capped 2×); clamp [0.05, 1]
| Site scope | optional `siteId` narrows patrol recency, but `theftNight` calls without it (FS-4)
| Outage | powered controls drop out (`powerAvailable`), so the factor rises toward 1 during an outage
| Floor | 0.05
| Persisted state | none (pure)
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.

## Gap (FS-4)
A patrol at site A raises the farm-wide `lastPatrol` stamp, so theft at site B is also discounted. Controls are farm-wide, so only patrol recency is site-scoped in principle.
