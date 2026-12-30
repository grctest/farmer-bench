# Stage 5 — Effect on persisted state

## What was checked

- `applyAutomationEffect` (`automation-effects.ts:999`) switches on kind. The
  `security_camera` branch (`:1021-1037`) returns `{ state, notes: [{
  code: 'AUTOMATION_SECURITY_MONITORED', ... }] }` with the **same** `state`
  object. This is honest notice-only behaviour and is labelled
  `AUTOMATION_ASSET_EFFECTS.security_camera = 'notice_only'`
  (`automation-assets.ts:786`), published through `get_automation_status`
  (`assetEffects`, `security.cameraEffect`, `security.note`).
- The camera's real consequence is indirect and live:
  1. `installedSecurityCameras(state)` (`automation-assets.ts:354`) counts
     cameras with `conditionPct > 0 && powerAvailable(state)`.
  2. `theftDeterrenceBreakdown` (`farm-security.ts:503`) sets
     `cameraShare = installedSecurityCameras(state) > 0 ? 0.25 : 1`; multiplies
     `controlShare` (installed, powered, persisted controls, coverage × condition),
     `patrolShare` (`0.9` when a patrol is within 7 days, else `1`), and
     `exposureShare` (`theftExposureFactor`, failed fence/gate uplift, cap 2×);
     rounds to 3 decimals and clamps to `[0.05, 1]`.
  3. `theftDeterrenceFactor` (`:563`) returns the clamped factor.
  4. `theftNight` (`finance/transfers-night.ts:198`) computes
     `rawLossCents = round(lossBySeverity × theftDeterrenceFactor(next))` for
     an active theft event (`25,000 / 10,000 / 2,500` by severity), posts
     `losses`/`cash` once per `settlement:theft:<event.id>:<year>`, and books
     any cash shortfall as an uncovered obligation. The `THEFT_LOSS` notice
     prints the base loss, the deterrence factor and the cash cap.
- No inventory or herd state is touched by the camera (correct for a security
  asset). No caller-supplied value reaches the factor.
- The camera's 0.1 h/day profile also feeds
  `automationLabourHoursForState` → `overheadReserveHoursForState`
  (`scheduler/capacity.ts:551`), a persistent schedulable-budget effect.

## Trace

| Step | Detail |
|---|---|
| Public tool / action | none directly; driven by the Night tick |
| Provider schema | n/a |
| Availability | Night tick (`completedClock.phase === 'night'`) |
| Handler | `runNightAutomations` → `executeAutomationAsset` → `applyAutomationEffect` |
| Engine mutation | camera branch mutates nothing; `theftNight` posts ledger and finance.cashCents |
| Scheduler / Night caller | `createFinanceSystem` → `theftNight` (`finance-system.ts:171`) |
| Persisted state | `ledger` posting, `finance.cashCents`, optional `accounts_payable` obligation, `notices` |
| Invariants | ledger balance and cash invariants in `assertSummaryInvariants` |
| Observation / alert | `AUTOMATION_SECURITY_MONITORED`; `THEFT_LOSS`; `theftDeterrenceBreakdown` via `get_security_status` and observation |
| Ledger / NAV | losses debit / cash credit (capped), uncovered payable; NAV cash falls by realised loss |
| Exact source symbol | `applyAutomationEffect`, `installedSecurityCameras`, `theftDeterrenceBreakdown`, `theftNight` |
| Evidence class | `source-verified` |

## Evidence matrix

| Claim | Source location | Class |
|---|---|---|
| Camera branch returns input state, one notice | `automation-effects.ts:1021-1037` | source-verified |
| Effect class is `notice_only` | `automation-assets.ts:786-799` | source-verified |
| Camera share 0.25 only when serviced + powered | `farm-security.ts:508`, `automation-assets.ts:354-363` | source-verified |
| Multipliers and `[0.05, 1]` clamp | `farm-security.ts:503-561` | source-verified |
| Realized loss consumes the factor; once-key; cash cap | `transfers-night.ts:198-287` | source-verified |
| Labour hours feed capacity reserve | `automation-assets.ts:437`, `scheduler/capacity.ts:551-560` | source-verified |

## Outcome

**Fully functional** for the indirect seam. The honest notice-only labelling
is correct. Caveat recorded at stage 6: the deterrence read does not depend on
rule binding (SC-M1).

