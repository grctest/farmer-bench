# Findings and fixes — farm security controls

Every finding is re-derived from current source in this run. Evidence class: **source-verified** (read from `src/`). No finding rests on a prior audit or a runtime probe.

| Id | Severity | Title | Evidence |
| --- | --- | --- | --- |
| S-H1 | High | The patrol bonus can never reach realized theft loss | source-verified |
| S-H2 | High | One investigated alarm pays standing every seven days indefinitely | source-verified |
| S-M1 | Medium | Expired controls permanently occupy the 12-record cap | source-verified |
| S-L1 | Low | Persisted security records are not validated against real sites | source-verified |

---

## S-H1 (High) — The patrol bonus can never reach realized theft loss

**Evidence.** `theftDeterrenceFactor` applies `factor *= 0.9` only when `patrolFresh(security?.patrols?.[siteId])` and `siteId !== undefined` (`src/farmbench/engine/farm-security.ts:493-500`). The only settlement caller is `theftNight`, which calls `theftDeterrenceFactor(next)` with no site (`src/farmbench/engine/finance/transfers-night.ts:210-212`).

**Impact.** The `run_security_patrol` tool ("A fresh patrol lowers realized theft loss for seven days", 1,200c) is notice/status-only: the Night loss never changes. The advertised capability is dead while the cost is real.

**Fix.** Resolve the patrolled site in `theftNight` (e.g. the most recent patrol across sites when no site is meaningful), or make the no-site form of `theftDeterrenceFactor` use the latest patrol stamp. Keep `securityStatusView` site-scoped.

**Regression.** Positive: a fresh patrol lowers the next theft loss by 10% (factor ×0.9) and an expired patrol does not. Negative: without any patrol the factor is unchanged; a patrol at one site does not credit a different site's status row.

## S-H2 (High) — One investigated alarm pays standing every seven days indefinitely

**Evidence.** The community Night pass reads every retained alarm (`src/farmbench/engine/community.ts:1160-1183`); an investigated alarm grants `SECURITY_ALARM_INVESTIGATION_STANDING_DELTA = 2` (`:1201-1213`, `:44-47`), deduped only by a 7-day notice window (`:1374-1385`). Investigated alarms are retained until the 12-record cap prunes them (`src/farmbench/engine/farm-security.ts:322-333`), so with fewer than 12 alarms the same record pays forever.

**Impact.** One 800c investigation (alarm raising is free) yields about +2 standing per week, enough to reach the 100 maximum within a year. Standing moves buyer multipliers and terms (`community.ts#communityStandingMultiplier`), so this is a repeatable economic exploit. An open alarm symmetrically docks standing every week until investigated.

**Fix.** Stamp the alarm's community effect once (persisted field or a `security-alarm:<id>` marker) or retire the alarm after its first post-investigation effect. Make the open-alarm complaint once per alarm, not once per week.

**Regression.** Positive: investigating one alarm moves standing exactly once and a second week with the same record moves nothing. Negative: a new alarm still files its one complaint and investigation still clears it.

## S-M1 (Medium) — Expired controls permanently occupy the 12-record cap

**Evidence.** Deterrence skips a control past `persistenceDays` (`src/farmbench/engine/farm-security.ts:478-489`), but the array is never pruned and the install cap counts it (`:214-216`).

**Impact.** After 12 lifetime installs, no new control can be bought even though all old ones deter nothing. This is a repeat-year failure (365-day persistence vs a 12-record cap).

**Fix.** Prune expired controls at Night or before the cap check (keep alarms and patrols separate).

**Regression.** Positive: an expired control is removed after its persistence window and a new install succeeds. Negative: an in-date control is retained and still deters.

## S-L1 (Low) — Persisted security records are not validated against real sites

**Evidence.** `assertSecurityState` (`src/farmbench/engine/state/invariants-extra.ts:1719-1756`) checks non-empty site strings, ids, condition and day bounds, but not that `control.siteId`/`alarm.siteId` names a structure, field, parcel or `yard`, nor that `patrols` keys are real sites. Only `installSecurityControl`/`runSecurityPatrol`/`raiseSecurityAlarm` validate (`farm-security.ts:113-121`, `:204-206`, `:272-274`, `:318-320`).

**Impact.** A restored or hand-edited state can name a phantom site that deterrence (farm-wide) and status reads then report.

**Fix.** Resolve each site through `isValidSecuritySite` (a pure helper of the field/structure/parcel sets) in the invariant.

**Regression.** Positive: a phantom site fails validation. Negative: valid `yard`, structure, field and parcel sites pass.
