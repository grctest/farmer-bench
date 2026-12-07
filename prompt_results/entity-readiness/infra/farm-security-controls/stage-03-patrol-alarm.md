# Stage 3 - Patrol and alarm

**Verdict: Partially functional.**

## Evidence matrix

| Item | Evidence |
| --- | --- |
| Patrol cost | 1,200c posted by `runSecurityPatrol` - `farm-security.ts:267-309` (source-verified) |
| Patrol stamp | Per-site `patrols[siteId]` plus last-patrol fields - `farm-security.ts:295-300` (source-verified) |
| Patrol idempotency | **None**: the same day can be patrolled again and charged again - `farm-security.ts:279-285` (source-verified) |
| Raise alarm | Free, bounded to 12 with drop of investigated alarms - `farm-security.ts:312-376` (source-verified) |
| Investigate | 800c, marks `investigated`, clears alert - `farm-security.ts:379-427` (source-verified) |
| Alarm effect on loss | **None**: `investigated` is not read by `theftDeterrenceFactor` or `theftNight` - grep of `farm-security.ts` / `transfers-night.ts` (source-verified) |
| Alert | `securityAlerts` reports uninvestigated alarms - `farm-security.ts:559-596` (source-verified) |

## Trace

`run_security_patrol` -> `runSecurityPatrol` -> pay -> stamp. `raise_security_alarm`
-> bounded record. `investigate_security_alarm` -> pay -> mark. Patrols and alarms
mutate state, but neither changes the theft outcome; see Stage 4.
