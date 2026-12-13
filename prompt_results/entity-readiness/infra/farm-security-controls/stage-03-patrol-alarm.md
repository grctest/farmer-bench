# Stage 3 — Patrol and alarm

**Result: Partially functional.** Patrols and alarms mutate state once per call, but the patrol benefit never reaches settlement (S-H1) and alarm bookkeeping regenerates a standing effect indefinitely (S-H2).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Patrol tool | `run_security_patrol`, `operations`, `M/A/E`, 1,200c | `src/farmbench/tools/registry/farm-security.ts:63-80`; `farm-security.ts:66-67`, `:267-309` | source-verified |
| Patrol guards | site validated; cash checked; one 1,200c posting; writes `patrols[siteId]` and `lastPatrol*` | `src/farmbench/engine/farm-security.ts:272-308` | source-verified |
| Patrol idempotency | none: a second call the same day charges again and overwrites the same stamp | `src/farmbench/engine/farm-security.ts:278-308` | source-verified |
| Patrol freshness | seven days from the stamp | `src/farmbench/engine/farm-security.ts:493-497` | source-verified |
| Patrol in settlement | `theftNight` calls `theftDeterrenceFactor(next)` with **no site id**; the function credits a patrol only when `siteId !== undefined` | `src/farmbench/engine/finance/transfers-night.ts:210-212`; `farm-security.ts:498-500` | source-verified |
| Alarm raise | `raise_security_alarm`, free, valid site, bounded 12, prunes investigated records only at the cap, seeded id with a persisted sequence | `src/farmbench/engine/farm-security.ts:311-376`; `tools/registry/farm-security.ts:81-100` | source-verified |
| Alarm investigate | `investigate_security_alarm`, 800c, `UNKNOWN_ID`/`ALREADY_CONTAINED`/`INSUFFICIENT_FUNDS`, marks `investigated: true` | `src/farmbench/engine/farm-security.ts:378-427`; `tools/registry/farm-security.ts:101-118` | source-verified |
| Alarm retention | investigated alarms stay in state until cap pruning | `src/farmbench/engine/farm-security.ts:322-333` | source-verified |
| Community consequence | Night pass: an open alarm files a trespass complaint; an investigated alarm grants standing, at most once per 7 days per retained alarm, repeating forever | `src/farmbench/engine/community.ts:1160-1213`, `:1374-1408` | source-verified |
| Standing delta | investigated `+2`; open complaint magnitude `0.6` | `src/farmbench/engine/community.ts:41-47` | source-verified |

## Finding S-H1 (High) — the patrol bonus is unreachable in realized theft loss

The patrol tool advertises "A fresh patrol lowers realized theft loss for seven days", and `theftDeterrenceFactor` applies `factor *= 0.9` for a fresh patrol. But the only settlement caller passes no site id (`transfers-night.ts:211`), and the function sets `patrolled = false` when `siteId === undefined` (`farm-security.ts:498-500`). The 1,200c patrol can therefore never change the Night loss; only status reads that pass a site show the 0.9. Fix: pass the patrolled site (or apply the most recent patrol) in `theftNight`, or make the no-site form use the latest patrol stamp. Regression: a fresh patrol lowers the next theft loss by 10%; an unfresh one does not.

## Finding S-H2 (High) — one investigated alarm pays standing every seven days for the rest of the run

`securityAlarmNightSignals` reads every retained alarm each Night; `applySecurityAlarmInvestigationEffect` grants `+2` standing, deduped only by a 7-day notice window (`community.ts:1374-1408`, `:1201-1213`). Because investigated alarms are retained (`farm-security.ts:322-333`), one 800c investigation yields +2 standing roughly every week indefinitely (about 104 points a year, enough to pin standing at the 100 maximum). An open alarm symmetrically files a trespass complaint every week until investigated. Fix: once-key the alarm's community effect by alarm id (persisted stamp) or remove the alarm after its first post-investigation effect. Regression: investigating one alarm moves standing once; a second week with the same retained alarm moves nothing.

## Note

Each patrol call is honest as "one patrol" (it charges each time), so the repeat charge is not ranked; the defect is that none of them reach settlement.
