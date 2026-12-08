# Findings and fixes - farm-security farmer

Evidence classes: source-verified (file:line), committed-artifact,
runtime-probed (none), historical.

## Ranked findings

### S1 - High - patrols never reduce theft

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/finance/transfers-night.ts#theftNight`
  (`:179`), `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`
  (`:493-500`).
- Why: `theftNight` calls `theftDeterrenceFactor(next)` with no site. Inside
  the factor, `patrolled = siteId === undefined ? false : patrolFresh(...)`,
  so the 0.9 patrol multiplier is never applied. The tool description
  ("A fresh patrol lowers realized theft loss for seven days",
  `registry/farm-security.ts:71`) and the factor's own doc comment
  (`farm-security.ts:466-468`) both promise a patrol benefit that the theft
  path does not deliver. The carried F1 understated this as cross-site
  leakage; in fact no site gets credit.
- Exact fix: pass the event's site to `theftDeterrenceFactor` from
  `theftNight` (theft events need a site field), or restore the documented
  farm-wide fallback to the most recent patrol when `siteId` is omitted.
- Regression, positive: a fresh patrol at the robbed site lowers the posted
  loss by 10% (and a stale patrol does not).
- Regression, negative: no patrol leaves the factor unchanged.
- Re-verified: `src/farmbench/engine/finance/transfers-night.ts:179` and
  `src/farmbench/engine/farm-security.ts:498-500` (source-verified; theft
  events still carry no site field).
- Fix assessment: Needs improvement - prefer the documented farm-wide
  fallback (most recent patrol) until theft events carry a site, because
  adding a site to events touches event generation and persistence.

### S2 - High - controls expire after 365 days and cannot be renewed

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`
  (`:482-488`), `#installSecurityControl` (`:210-213`), `#SECURITY_CONTROLS`
  (`:22-51`).
- Why: each profile has `persistenceDays: 365`; after that the control is
  skipped. The duplicate guard rejects reinstalling the same site+control
  forever, there is no removal or repair action, and the expired record still
  counts against `MAX_SECURITY_CONTROLS`. After one year a fully hardened
  farm is unprotected and cannot re-harden.
- Exact fix: add a repair/renew action (reset `installedYearIndex/Day` and
  charge upkeep), or let `installSecurityControl` replace an expired record
  instead of returning `DUPLICATE_CONTROL`, and prune expired controls from
  the cap count.
- Regression, positive: an expired control can be renewed and contributes
  again.
- Regression, negative: a live duplicate is still rejected.
- Re-verified: `src/farmbench/engine/farm-security.ts:22-51`, `:210-216`,
  `:482-488` (source-verified).
- Fix assessment: Valid as written; renewing in place also needs the cap
  count to ignore expired records (`:214-216`).

### S3 - Medium - status and theft path disagree on patrol and alarm counts

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/farm-security.ts#securityStatusView`
  (`:518-556`), `#securityAlerts` (`:560-596`).
- Why: `patrolDaysRemaining` is derived from `lastPatrol` even when no site
  is passed (`:527-536`, `:547-548`), while `theftDeterrenceFactor(state, undefined)`
  ignores that patrol (`:498-500`). So the status can show a fresh patrol
  while the factor used for theft does not. Also `openAlarms` is
  `securityAlerts(state).length` (`:542`), which includes the failed-perimeter
  alert, not only alarms.
- Exact fix: derive both the displayed factor and `patrolDaysRemaining` from
  the same site argument, and set `openAlarms` to the count of
  `!investigated` alarms.
- Regression, positive: status with no site reports the same patrol credit
  the theft path uses, and `openAlarms` equals the open alarm count.
- Regression, negative: a failed fence still raises its separate alert
  without inflating `openAlarms`.
- Re-verified: `src/farmbench/engine/farm-security.ts:527-548` (patrol
  display), `:542` (`openAlarms`), `:560-596` (`securityAlerts` includes the
  perimeter alert) (source-verified).
- Fix assessment: Valid as written.

### S4 - Low - powered-control power check is farm-wide, not per site

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`
  (`:490`), `src/farmbench/engine/power-system.ts#powerAvailable` (`:215-224`).
- Why: `powerAvailable` is a farm-wide boolean, so a grid outage disables
  every powered control at every site at once. That is plausible but means a
  site with its own generator cannot keep its alarm powered.
- Exact fix: if per-site power is intended, resolve power at the control's
  `siteId`; otherwise document the farm-wide rule in `SECURITY_CONTROLS`.
- Regression, positive: a site-backed generator keeps that site's powered
  controls active during a grid outage.
- Regression, negative: a full outage still disables unbacked controls.
- Re-verified: `src/farmbench/engine/farm-security.ts:490`,
  `src/farmbench/engine/power-system.ts:215-224` (source-verified;
  `powerAvailable` takes no site argument).
- Fix assessment: Valid as written if per-site power is intended; otherwise
  document the farm-wide rule.

### S5 - Low - control condition never changes

- Evidence: source-verified.
- File/symbol: `src/farmbench/engine/farm-security.ts#SecurityControlRecord`
  (`:123-131`), `#securityControlView` (`:430-464`),
  `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`
  (`:1604-1641`).
- Why: `conditionPct` is set to 100 and never decayed or repaired, yet the
  deterrence math multiplies by it and the invariant validates it. The field
  implies a maintenance loop that does not exist.
- Exact fix: either decay condition in a Night pass with a repair action, or
  remove `conditionPct` from the model and use persistence alone.
- Regression, positive: condition decays and a repair restores deterrence.
- Regression, negative: a new control starts at 100 and contributes full
  coverage.
- Re-verified: `src/farmbench/engine/farm-security.ts:227` (the only
  `conditionPct` writer for controls), `:430-464`, `:482-491`, and
  `src/farmbench/engine/state/invariants-extra.ts:1604-1641`
  (source-verified).
- Fix assessment: Valid as written.

## Enhancement pass summary

- S1 - Confirmed High (source-verified, `transfers-night.ts:179`).
- S2 - Confirmed High (source-verified, `farm-security.ts:210-216`).
- S3 - Confirmed Medium (source-verified, `farm-security.ts:542,527-548`).
- S4 - Confirmed Low (source-verified, `power-system.ts:215-224`).
- S5 - Confirmed Low (source-verified; `conditionPct` only written at
  `farm-security.ts:227`).
- Carried F4 alarm cap - Confirmed resolved (`farm-security.ts:323-344`).
- Carried F3 theft receivable - Confirmed resolved (`transfers-night.ts:209-218`).
- New findings: none.
- Not re-checked: 365-day economics, protected-vs-unprotected loss comparison
  (runtime not re-probed).
