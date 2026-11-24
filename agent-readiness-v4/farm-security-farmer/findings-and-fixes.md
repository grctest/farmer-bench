# Findings and fixes — farm-security farmer (v4)

Severity-ranked, re-derived against current source. All findings were NEW in v3 (new prompt 79, no v1/v2 folder); the post-v3 "security deterrence" remediation in `CHANGELOG.md`/`lat.md/agent-readiness.md#V3 findings remediation` was re-verified. "Probe" rows come from a light seed-1 dispatcher run; the rest are **source-verified, runtime not re-probed**.

## Status summary

| ID | Severity | v3 | v4 | One-line change |
|---|---|---|---|---|
| FS-01 | Critical | NEW | FIXED | Unique alarm ids; no phase-tick invariant crash. |
| FS-02 | High | NEW | FIXED | Deterministic per-year theft day; seed 1 rolls a theft night. |
| FS-03 | High | NEW | FIXED | Single deterrence-scaled theft posting owner. |
| FS-04 | Medium | NEW | PARTIAL | Site validation landed; deterrence still farm-wide. |
| FS-05 | Medium | NEW | still-open | Status/catalog observability unchanged. |
| FS-06 | Medium | NEW | still-open | Camera wear still silently voids deterrence. |
| FS-07 | Medium | NEW | still-open | Spend still not repaid by avoidable loss. |
| FS-08 | Low | NEW | still-open | No neighbour/reactive alarm effects. |

## FS-01 — Critical — FIXED

**Evidence (probe + source).** `raiseSecurityAlarm` now builds the id with `uniqueNoticeId(\`ALARM-${year}-${day}-${Math.floor(draw*1e6)}\`, alarms)` (`src/farmbench/engine/farm-security.ts:254-264`). Probe: two same-site/same-day raises returned `ALARM-0-1-555893` and `ALARM-0-1-555893-2`; the duplicate-id class that tripped `assertSecurityState` is gone. `assertSecurityState` still requires unique ids at `src/farmbench/engine/state/invariants-extra.ts:1213-1228`.

**Fix.** None.

## FS-02 — High — FIXED

**Evidence.** `events.ts` now computes a seeded per-year `theftDay` (`src/farmbench/engine/events.ts:256-261`) and triggers theft on that night when `annualProbability > 0` (`:270-273`). With `events.json` theft `annual_probability: 0.05` (>0), every seed-year gets exactly one deterministic theft night, so seed 1 no longer rolls zero events. This closes the "nothing to deter" finding without an arbitrary probability constant.

**Fix.** None. Note the seed still sees one *low-band* loss (FS-07).

## FS-03 — High — FIXED

**Evidence.** The events tick loop now posts an `eventLossCents` only for `fire` (`src/farmbench/engine/events.ts:361-385`); the old undeterred theft `Event loss` branch is gone. Theft is posted solely by `theftNight` (`src/farmbench/engine/finance/transfers-night.ts:143-188`) at `lossBySeverity × theftDeterrenceFactor(next)` (`:154-163`), capped at cash, with balanced `losses`/`cash` entries (`:165-186`). Deterrence now touches 100% of the realized theft posting.

**Fix.** None.

## FS-04 — Medium — PARTIAL

**Evidence.** `installSecurityControl`, `runSecurityPatrol` and `raiseSecurityAlarm` all now reject unknown sites via `isValidSecuritySite` (`src/farmbench/engine/farm-security.ts:70,153,209,247`), returning `UNKNOWN_SITE` — the probe's "NO-SUCH-SITE succeeds" case is closed. However `theftDeterrenceFactor(state)` (`:345`) still takes no site and iterates all controls farm-wide, so site-targeted protection and per-site exposure remain unmodeled.

**Residual fix.** If targeting is intended, extend `theftDeterrenceFactor(state, siteId?)` and have `theftNight` compute per-site exposure; otherwise document deterrence as whole-farm in `lat.md/land-water.md#Farm security`.

## FS-05 — Medium — still-open

**Evidence (probe + source).** `get_security_status.data` keys were `["controls","alarms","openAlarms","theftDeterrenceFactor"]` (`src/farmbench/tools/registry/farm-security.ts:114-122`); `SECURITY_CONTROLS` coverage/power/persistence/cost (`farm-security.ts:18-49`) is still not exposed, no `get_security_catalog` tool exists, and observation merges only `securityAlerts` (`src/farmbench/engine/observe-views.ts:1767`). Patrol recency and coverage gaps are not shown before a theft night.

**Fix.** Extend `get_security_status` with per-control `{coverage,powerRequired,powered,persistenceDays,daysRemaining}` and `patrolDaysRemaining`; add a `security` observation view with factor, patrol recency and powered coverage.

## FS-06 — Medium — still-open

**Evidence.** `theftDeterrenceFactor` still depends on `installedSecurityCameras` requiring `conditionPct > 0` (`src/farmbench/engine/automation-assets.ts:306-314`) while `useAutomationAsset` decrements condition nightly (`src/farmbench/engine/automation.ts:200-220`). No wear alert names `service_automation`; `observe-views.ts` has no camera-condition branch. Source-verified, runtime not re-probed.

**Fix.** Add an automation-wear alert when a security camera's `conditionPct <= 20` naming `service_automation`; optionally degrade deterrence proportionally with condition.

## FS-07 — Medium — still-open

**Evidence.** `theftNight` loss bands remain `2500/10000/25000` cents (`transfers-night.ts:154-159`); the deterministic seed-1 theft is low band. Control costs (`SECURITY_CONTROLS.costCents`, `farm-security.ts:18-49`) plus camera and patrol spend still dwarf the ≤$25 deterred leg. Seeds 2/3 of the reference are now profitable but that is general calibration, not a security payoff (see `findings-and-fixes.md` profit note in stage 7).

**Fix.** After calibrating theft severity/exposure via external data, add a regression comparing hardened vs unhardened NAV on a theft-active seed. Do not invent constants.

## FS-08 — Low — still-open

**Evidence.** `src/farmbench/engine/community.ts` still has no alarm/patrol/security hooks, and `raiseSecurityAlarm` has no engine caller outside its tool handler. No world trigger raises alarms on a theft night, so investigation is a self-imposed `$8` expense. Source-verified, runtime not re-probed.

**Fix.** If neighbour effects are intended, call `adjustNeighbourStanding`/`recordNeighbourComplaint` from alarm/patrol handlers with bounded deltas; otherwise document alarms as agent-authored role-play and drop the economic expectation.

## v3 findings closed by applied fixes

FS-01, FS-02 and FS-03 are verified closed by the post-v3 security remediation (unique ids, deterministic theft night, single deterrence-scaled posting). FS-04 is partially closed (site validation). FS-05, FS-06, FS-07 and FS-08 remain open. No NEW or REGRESSED defects in v4.
