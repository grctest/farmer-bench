# 05 — Deterrence math

Goal: verify `theftDeterrenceFactor` combines serviced/powered cameras, control condition/persistence, power availability and patrol recency exactly once, with a floor and outage behaviour.

**Post-remediation status (2026-12-31): Functional.** Condition now wears nightly (FS-6), site scope is respected (FS-4), and open alarms contribute `alarmShare` (FS-1).

**Original stage verdict (pre-remediation, 2026-12-29): Functional as written (source-verified); the floor and outage rules are correct. Two inputs are effectively constant/global (FS-6, FS-4).**

## Single authority

`src/farmbench/engine/farm-security.ts#theftDeterrenceBreakdown` (line 505) is the one computation; `theftDeterrenceFactor` (line 561) returns `.factor` from it. Callers: `transfers-night.ts#theftNight` (loss), `securityStatusView` (status), `observe-views.ts` perimeter, `operations.ts` `get_automation_status`.

```
cameraShare  = installedSecurityCameras(state) > 0 ? CAMERA_LOSS_SHARE (0.25) : 1
controlShare = Π over controls where live:
                 (1 - coverage * conditionPct/100)
patrolShare  = fresh patrol within 0..7 days ? 0.9 : 1
exposureShare = min(2, Π over {fence,gate} (1 + uplift * (1 - infrastructureKindFactor)))
rawFactor    = round(cameraShare * controlShare * patrolShare * exposureShare, 3)
factor       = clamp(rawFactor, 0.05, 1)
```

- `installedSecurityCameras` (`automation-assets.ts:354`) counts `kind === 'security_camera'` assets with `conditionPct > 0` **and `powerAvailable(state)`**.
- `powerAvailable` (`power-system.ts:268`): true when no power seam, `gridUp`, or a usable generator whose de-rated kW covers installed automation load.
- Control liveness (`farm-security.ts:515-529`): skip when `profile === undefined`, `elapsed < 0`, `elapsed > persistenceDays` (365), `conditionPct <= 0`, or `powerRequired && !powerAvailable(state)`.
- Patrol liveness: `0 <= now - stamp <= 7`, where `now = yearIndex*365 + day`.
- `theftExposureFactor` (`farm-security.ts:101`) is capped at 2 and applies `1 + 0.35` per failed fence and `1 + 0.2` per failed gate scaled by (1 - condition factor).

## Each term applied exactly once

| Term | Where applied | Duplicated? |
|---|---|---|
| camera | `cameraShare` (one term) | no |
| controls | multiplicative loop (once per control) | no |
| patrol | `patrolShare` (one term, 0.9) | no |
| exposure | `exposureShare` (one term) | no |
| floor/rounding | once after the product | no |

`securityControlView.powered` and `securityStatusView.powered` expose the same `powerAvailable` read, so status and settlement agree.

## Floor and outage behaviour

- **Floor:** `Math.max(0.05, Math.min(1, rawFactor))`; `floorApplied` is reported. Reachable: full controls at one site + camera + fresh patrol gives `0.25 * (0.8*0.72*0.88*0.78) * 0.9 = 0.0889`; stacking controls across multiple sites (allowed because controls from all sites sum, see FS-4) can push `rawFactor` below 0.05 and hit the floor (e.g. 3 sites ≈ 0.0139 → 0.05).
- **Outage:** a powered control or camera stops contributing while `!powerAvailable`; unpowered `lock`/`gps_tracker` keep contributing. When power returns the term re-enters automatically (recomputed every read/settlement). There is no separate "power needed at install" beyond the install-time check; both gates exist.
- **Persistence/condition:** persistence (365-day elapsed) is live; **condition is dead** — no code path writes `conditionPct` after install (FS-6).
- **Exposure on failure:** a failed fence/gate raises the factor up to the 2× cap; `securityAlerts` and the gate card read the same `theftUpliftForKind`, so disclosure matches settlement.

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | n/a (helper) | exposed via `theftDeterrenceFactors` on `get_security_status` and observation |
| Reachable | n/a | pure function of persisted state |
| Executed | pass | consumed by `theftNight` and status |
| Effective | pass as arithmetic; partial inputs | camera/power/patrol live; condition constant (FS-6); all-site aggregation (FS-4) |
| Observable | pass | breakdown publishes each share and `floorApplied` |
| Settled/durable | pass | pure recomputation from persisted state each read |
| Repeatable | pass | deterministic |

Evidence class: **source-verified**.
