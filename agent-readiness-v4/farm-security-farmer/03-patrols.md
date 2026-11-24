# Stage 3 — Patrols (v4)

**Works now.** `run_security_patrol` (`src/farmbench/tools/registry/farm-security.ts:48-64`) calls `runSecurityPatrol` (`src/farmbench/engine/farm-security.ts:204-238`), which pays `PATROL_COST_CENTS` through `paySecurity`, validates the site (`:209`), and stamps `lastPatrolYearIndex`/`lastPatrolDay`. The seven-day decay into `theftDeterrenceFactor` is intact (`:324-355`), so a fresh patrol measurably lowers the night multiplier for a week.

**Fixed since v3 (FS-04 partial).** Unknown sites are now rejected (`:209`).

**Still-open.** Patrol recency and days-remaining are not published by `get_security_status` or observation (FS-05), so an agent cannot see the clock without reading state. Source-verified, runtime not re-probed.

**Fix.** Publish `patrolDaysRemaining` derived from `lastPatrolYearIndex`/`lastPatrolDay`; see `findings-and-fixes.md#FS-05`.
