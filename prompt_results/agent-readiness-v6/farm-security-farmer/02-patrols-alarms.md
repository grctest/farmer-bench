# Stages 3-4 - Patrols and alarms

Source-only: no seed, no probe; runtime behaviour **not re-probed**. Claims **source-verified**.

## Stage 3 - Patrols

Tool: `run_security_patrol` (operations, `M/A/E`, order 96.2) -> `src/farmbench/engine/farm-security.ts#runSecurityPatrol`.

| Check | Source-verified behaviour |
| --- | --- |
| Site validation | `UNKNOWN_SITE` via `isValidSecuritySite`. |
| Paid labour/cash | `PATROL_COST_CENTS` 1,200 posted to `repairs`/`cash`; `INSUFFICIENT_FUNDS` below it. |
| Seven-day clock | `patrols[siteId] = {yearIndex, day}` and `lastPatrolYearIndex/Day`; `theftDeterrenceFactor` treats a stamp 0..7 days old as fresh and applies x0.9. |
| Site scope vs farm-wide | The stamp is per site, but settlement calls `theftDeterrenceFactor(next)` **without** `siteId` (`transfers-night.ts:211`), which reads only `lastPatrolYearIndex/Day` - the latest patrol on **any** site. So a patrol at site A still protects site B (FS-4). |
| Repeat calls | Allowed; each call charges 1,200 cents again while the stamp is unchanged for the day (FS-6). |
| Observable decay | `patrolDaysRemaining` = `max(0, 7 - (now - stamp))` in status. |

Stage 3 verdict: **partially functional** - the clock and costs are real; per-site semantics are not honoured at settlement, and same-day repeats are charged without benefit.

## Stage 4 - Alarms

Tools: `raise_security_alarm` (96.3) -> `raiseSecurityAlarm`; `investigate_security_alarm` (96.4) -> `investigateSecurityAlarm`.

| Check | Source-verified behaviour |
| --- | --- |
| Bounded records | `MAX_SECURITY_ALARMS` 12, enforced by `assertSecurityState`. |
| Seeded ids | `ALARM-<seq>-<floor(draw*1e6)>`, draw = `uniform(seed,'events',day,'alarm:<site>:<year>',0)`, seq from `nextSequenceAfter('ALARM', alarms, alarmSequence)`. |
| High-severity alerts | `securityAlerts` emits `high` for each uninvestigated alarm with `enablingTool: investigate_security_alarm`. |
| Paid response | Investigation costs `INVESTIGATION_COST_CENTS` 800 (repairs/cash), `INSUFFICIENT_FUNDS` guard. |
| One-time resolution | `ALREADY_CONTAINED` on a second investigation; the alert disappears. |
| Cap recovery | At the cap, investigated alarms are pruned (oldest first); if too few are investigated -> `RECORD_CAP_EXCEEDED`. Prior F4 resolved. |
| Effect on theft | **None.** No theft path or deterrence calculation reads `security.alarms`; investigating only clears the alert and charges cash (FS-1). |

Stage 4 verdict: **partially functional** - record/bounds/recovery work, but the alarm-response loop is economically inert: it cannot "make theft losses collapse" as the persona premise states.
