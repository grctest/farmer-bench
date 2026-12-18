# Stage 3 — Patrol and alarm

**Stage verdict: Fully functional** (mechanics); one scoped caveat recorded as `SEC-ALARM-NO-LOSS-PATH`.

Gate: *Executed + Observable/recoverable* — patrol and alarm each mutate state once per action and produce an investigable outcome; stale/duplicate actions reject specifically.

## What the design says

`lat.md/land-water.md#Farm security`: a patrol refreshes a seven-day deterrence clock for 1,200c; an investigation costs 800c; alarms become paid response work and surface as high-severity alerts. `lat.md/enterprise-economics#Ancillary income` / `lat.md/community-welfare#Community standing` govern the standing consequences of neighbour complaints.

## Complete trace

| Element | Finding | Source symbol | Evidence class |
|---|---|---|---|
| Public tools | `run_security_patrol` (96.2), `raise_security_alarm` (96.3), `investigate_security_alarm` (96.4), all `M/A/E`; alarm seed comes from `context.seed` (fallback `'farmbench'`). | `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries` | source-verified |
| Handler | Each reads `siteId`/`site_id` or `alarmId`/`alarm_id` and forwards to the engine with `state.clock`. | `src/farmbench/tools/registry/farm-security.ts` (`invoke`) | source-verified |
| Patrol mutation | `runSecurityPatrol`: validates site and funds, posts `PATROL_COST_CENTS` = 1,200, writes `lastPatrolYearIndex/Day` and `patrols[siteId] = {yearIndex, day}`. | `src/farmbench/engine/farm-security.ts#runSecurityPatrol`, `#PATROL_COST_CENTS` | source-verified |
| Alarm mutation | `raiseSecurityAlarm`: validates site; at the 12-record cap it drops only investigated alarms (rejects `RECORD_CAP_EXCEEDED` if too few); seeded id `ALARM-<seq>-<draw>` via `uniform`; appends one `SecurityAlarmRecord` with `investigated: false`; **no cash posts to raise**. | `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm`, `core/rng.ts#uniform`, `core/ids.ts#nextSequenceAfter` | source-verified |
| Investigation mutation | `investigateSecurityAlarm`: `UNKNOWN_ID` for missing, `ALREADY_CONTAINED` for investigated, `INSUFFICIENT_FUNDS` below 800c; posts `INVESTIGATION_COST_CENTS` = 800 and flips `investigated: true`. | `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm`, `#INVESTIGATION_COST_CENTS` | source-verified |
| Night caller (alarm consequence) | `applySecurityNightComplaints` reads open/investigated alarms, files at most `MAX_SECURITY_ALARM_COMPLAINTS_PER_NIGHT = 1` trespass complaint per night for an open alarm (magnitude 0.6), and grants `SECURITY_ALARM_INVESTIGATION_STANDING_DELTA = +2` standing for an investigated one, deduped by `SECURITY_ALARM_COMPLAINT` notice id. | `src/farmbench/engine/community.ts#securityAlarmNightSignals`, `#applySecurityAlarmCommunityEffect`, `#applySecurityAlarmInvestigationEffect`, `#applySecurityNightComplaints` | source-verified |
| Night caller (patrol consequence) | Patrol does not post at Night; its stamp is read by `theftDeterrenceFactor` when `theftNight` settles a theft event. | `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor`, `src/farmbench/engine/finance/transfers-night.ts#theftNight` | source-verified |
| Observation | `securityAlerts` emits a high-severity alert per uninvestigated alarm (`enablingTool: investigate_security_alarm`) plus a medium alert for failed perimeter assets; projected into observation alerts via `...securityAlerts(state)`. | `src/farmbench/engine/farm-security.ts#securityAlerts`, `src/farmbench/engine/observe-views.ts:5052` | source-verified |
| Ledger effect | Patrol: debit `repairs` / credit `cash` 1,200c. Investigation: debit `repairs` / credit `cash` 800c. Alarm raise: none. Both reduce `finance.cashCents` through `paySecurity`. | `src/farmbench/engine/farm-security.ts#paySecurity` | source-verified |
| Invariants | Cap 12 alarms, unique ids, non-empty site, day 1..365, boolean `investigated`. | `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState` | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Status |
|---|---|---|---|
| Patrol consumes 1,200c once and stamps freshness | `runSecurityPatrol` + `PATROL_COST_CENTS` | source-verified | Pass |
| Investigation consumes 800c once and clears the alert | `investigateSecurityAlarm` + `ALREADY_CONTAINED` guard | source-verified | Pass |
| Alarm produces an investigable outcome | `raiseSecurityAlarm` → `securityAlerts` → `investigate_security_alarm` | source-verified | Pass |
| Stale alarm rejects specifically | `ALREADY_CONTAINED` | source-verified | Pass |
| Cap overflow rejects specifically, cannot silently drop open alarms | `RECORD_CAP_EXCEEDED` when `investigatedIds.length < excess` | source-verified | Pass |
| Seeded, unique alarm id | `uniform(seed,'events',day,'alarm:<site>:<year>')` + `nextSequenceAfter('ALARM', …)` | source-verified | Pass |
| Consequences survive the tick | Community night pass consumes persisted alarm records each Night | source-verified | Pass |
| Alarm changes realised theft loss | No code path connects alarm state to `theftDeterrenceFactor`/`theftNight` | source-verified | **Gap** — `SEC-ALARM-NO-LOSS-PATH` |

## Notes

- The alarm's real consequence is neighbour-standing (and the 800c investigation cost), not theft loss. This is recorded as a scoped finding rather than silently accepted, because the settlement stage of the prompt explicitly treats "an alarm with no loss path" as a finding.
- Raising an alarm consumes no cash or owner hours; the documented cost is the investigation. A runtime dispatcher probe was not run, so tool admission is source-verified only (arg keys `siteId`/`site_id` and `alarmId`/`alarm_id` are present in the committed schema table).

Back to the [index](README.md).
