# Stage 4 — Deterrence

**Stage verdict: Partially functional**

Gate: *Effective* — `theftDeterrenceFactor` must be the single live authority connecting controls to a realised theft loss, not a notice.

## What the design says

`lat.md/land-water.md#Farm security`: `theftDeterrenceFactor` starts at `CAMERA_LOSS_SHARE = 0.25` only with a serviced, powered camera, multiplies each live control's coverage by condition, applies 0.9 for a patrol within seven days, then multiplies `theftExposureFactor`; failed fences/gates add uplift capped at 2×; the final factor is clamped to 0.05..1. `lat.md/finance-night#Transfers and compliance`: `theftNight` multiplies its severity loss by that factor.

## Complete trace

| Element | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Public tool | `get_security_status` publishes `theftDeterrenceFactor` and `theftExposureFactor`; `get_action_capacity` publishes `security.theftDeterrenceFactor` beside camera power state with an explicit note that the camera Night effect is notice-only. | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`, `src/farmbench/tools/registry/operations.ts:919-924` | source-verified |
| Handler | `securityStatusView(state, siteId?)` calls `theftDeterrenceFactor(state, siteId)` — the same authority settlement uses (modulo the optional site narrowing). | `src/farmbench/engine/farm-security.ts#securityStatusView` | source-verified |
| Mutation | Deterrence is a pure read, not a writer. No state mutation at this stage. | `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | source-verified |
| Night caller | `theftNight` computes `rawLossCents = round(lossBySeverity * theftDeterrenceFactor(next))` for each triggered theft event at its start tick. | `src/farmbench/engine/finance/transfers-night.ts#theftNight:210-212` | source-verified |
| Derivation | Base 0.25 iff `installedSecurityCameras(state) > 0` (kind `security_camera`, `conditionPct > 0`, powered); else 1. For each control: skip if unknown/past `persistenceDays`/zero condition/unpowered-required, else `factor *= 1 - coverage * condition/100`. Fresh patrol (0..7 days) `factor *= 0.9`. `factor *= theftExposureFactor`. Clamp `[0.05, 1]` rounded to 3 decimals. | `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`, `#theftExposureFactor`, `#theftUpliftForKind`, `src/farmbench/engine/automation-assets.ts#installedSecurityCameras`, `src/farmbench/engine/power-system.ts#powerAvailable` | source-verified |
| Observation | Observation view `perimeter` publishes `theftExposureFactor`, `theftDeterrenceFactor`, per-kind uplifts and failed ids; `securityAlerts` publishes failed-perimeter repair hint. | `src/farmbench/engine/observe-views.ts:2891-2897`, `src/farmbench/engine/farm-security.ts#securityAlerts` | source-verified |
| Ledger effect | None directly; the factor scales the `losses`/`cash` posting in stage 5. | `src/farmbench/engine/finance/transfers-night.ts#theftNight` | source-verified |
| Single authority | Only `theftNight` consumes the factor for settlement; status/tool reads publish the same function. No second theft multiplier exists in source. | grep of `src/farmbench/**` for `theftDeterrenceFactor` | source-verified |
| Cap / persistence | Controls live `persistenceDays = 365`; elapsed uses absolute year/day; `Math.max(0.05, Math.min(1, …))` floor. | `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `#theftDeterrenceFactor` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Factor derives from installed controls and camera | `theftDeterrenceFactor` control loop + `installedSecurityCameras` | source-verified | Pass |
| Factor changes realised loss | `theftNight` multiplies severity loss by it | source-verified | Pass |
| Single live authority | one producer, one Night consumer | source-verified | Pass |
| Failed fence/gate raises exposure | `THEFT_UPLIFT_BY_ASSET` (0.35/0.2), `theftExposureFactor` capped 2× | source-verified | Pass |
| Patrol recency is credited | 0.9 multiplier for a stamp within 7 days | source-verified | Pass |
| Distinct controls stack to the 0.05 floor | 4 distinct coverages at 2 sites + camera + fresh patrol reach the clamp | source-verified arithmetic | **Defect** — `SEC-STACK-FLOOR` |
| Site-narrowed status reachable via public tool | Handler supports `siteId`, but read-tool schema narrowing drops it | source-verified | **Gap** — `SEC-SITE-READOUT-UNREACHABLE` |

## Stacking arithmetic (source-verified, no runtime)

Coverage product for one site with all four distinct control types:
`0.8 × 0.72 × 0.88 × 0.78 = 0.3953664`.

- 4 controls + camera + fresh patrol: `0.25 × 0.3953664 × 0.9 = 0.08896` — above the floor.
- 8 controls (same four at two sites, allowed because the duplicate key is `site + controlId`) + camera + fresh patrol: `0.25 × 0.3953664² × 0.9 = 0.03517` → **clamped to 0.05**.
- 12 controls (the cap) reach the floor with room to spare.

Because `theftDeterrenceFactor` iterates every control with no site filter (and settlement calls it with no `siteId`), coverage compounds farm-wide; there is no diminishing-returns rule and no published marginal-value readout. The marginal value of later controls is zero once the clamp binds.

Back to the [index](README.md).
