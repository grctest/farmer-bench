# Stage 4: Alarms — farm-security farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Not functional once the 12-alarm cap is reached** — investigation does not free a slot.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Bounded records + seeded ids | `MAX_SECURITY_ALARMS:60` (12); `raiseSecurityAlarm` `:293-307` uses `uniform(seed,...)` + `uniqueNoticeId` | source-verified | pass |
| High-severity alerts | `securityAlerts` `:515-522` severity `'high'` for uninvestigated | source-verified | pass |
| Paid one-time resolution | `investigateSecurityAlarm` `ALREADY_CONTAINED` `:350`, `paySecurity` `:356-361` | source-verified | pass |
| Cap recovery | investigation only sets `investigated:true` (`:355`); record retained in `alarms` (`:369-370`); `raiseSecurityAlarm` counts all records (`:293-296`) | source-verified | **fail (F4)** |
| Alarm alert enabling tool | `securityAlerts` alarm message has no `enablingTool`, unlike perimeter alert `:528` | source-verified | gap (Low) |

## Complete trace
- **Tools**: `raise_security_alarm`, `investigate_security_alarm` (operations, M/A/E).
- **Engine**: alarms array append/in-place flag; no pruning.
- **Observation**: high-severity alerts → `observe-views.ts:2878`.
- **Finding**: F4 (High).
