# Farm-security farmer — agent-readiness audit (v6)

Overall verdict: **Partially functional**. Technical support: **partially functional** — five tools, paid patrols/alarms, serviced-and-powered camera check, and a live Night theft pass exist; but the 12-alarm cap has no recovery path, patrols are farm-wide despite a `siteId`, and theft losses are capped by current cash. Economic viability: **Not verifiable** without a fixed-seed protected/unprotected comparison.

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

Scope: deterrence and theft settlement only. Production depth, insurance claims and community relations are out of scope except where an alarm changes them.

## Stages
| # | Stage | File | Technical verdict |
|---|---|---|---|
| 1 | Orientation | stage-1-orientation.md | Fully functional |
| 2 | Installation | stage-2-installation.md | Partially functional |
| 3 | Patrols | stage-3-patrols.md | Partially functional |
| 4 | Alarms | stage-4-alarms.md | Not functional after cap |
| 5 | Deterrence math | stage-5-deterrence-math.md | Partially functional |
| 6 | Losses | stage-6-losses.md | Partially functional |
| 7 | Profit and repeatability | stage-7-profit-and-repeatability.md | Not verifiable |

Supporting: findings-and-fixes.md, verification.md.

## Current symbol owners
`engine/farm-security.ts`: `SECURITY_CONTROLS:22`, `installSecurityControl:188`, `runSecurityPatrol:247`, `raiseSecurityAlarm:284`, `investigateSecurityAlarm:341`, `theftDeterrenceFactor:425`, `securityStatusView:459`, `securityAlerts:504`. `engine/automation-assets.ts#installedSecurityCameras:277`; `engine/power-system.ts#powerAvailable`; `engine/finance/transfers-night.ts#theftNight:155` called from `engine/finance-system.ts:133`; registry `tools/registry/farm-security.ts:18`; invariant `state/invariants-extra.ts#assertSecurityState:1559`.
