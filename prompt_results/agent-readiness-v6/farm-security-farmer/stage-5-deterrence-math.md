# Stage 5: Deterrence math — farm-security farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — the product combines serviced/powered cameras, control condition/persistence, power and patrol recency exactly once, with a floor.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Camera factor requires service + power | `installedSecurityCameras` `automation-assets.ts:277-284` filters `conditionPct>0 && powerAvailable`; `CAMERA_LOSS_SHARE` applied once `farm-security.ts:426` | source-verified | pass |
| Control condition + persistence | `theftDeterrenceFactor` `:429-445` skips expired/condition<=0 and unpowered power-required controls, multiplies `1-coverage*(condition/100)` once each | source-verified | pass |
| Patrol recency once | `:446-452` → `factor*=0.9` once | source-verified | pass |
| Floor and outage | `Math.max(0.05, Math.min(1, round))` `:455`; outage skips powered controls `:443` and cameras (via `powerAvailable`) | source-verified | pass |
| Exposure multiplier | `theftExposureFactor(state)` `:454`, failure ids from `failedPerimeterAssetIds` | source-verified | pass |

## Complete trace
- **Consumers**: `theftNight` `transfers-night.ts:173`, `securityStatusView` `:487`, `tools/registry/operations.ts` projection.
- **Invariants**: `assertSecurityState` bounds controls/alarms.
