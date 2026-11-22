# Stage 3 — Patrols

## Intended behavior

Paid patrols refresh a seven-day deterrence clock. `lat.md/land-water.md#Farm security` states that `runSecurityPatrol` "refreshes a seven-day deterrence clock" and that a fresh patrol lowers realized theft loss; `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:346-353` implements the `0.9` multiplier within seven days.

## What works now

- `run_security_patrol` charges `PATROL_COST_CENTS = 1,200` ($12) through `paySecurity` and writes `lastPatrolYearIndex`/`lastPatrolDay` (`src/farmbench/engine/farm-security.ts#runSecurityPatrol:190-223`). Seed-1 probe: cash fell `9,395,000` -> `9,393,800`; `lastPatrolDay` became `1`.
- The multiplier is real and bounded by recency. Probe with a single lock: factor `0.88` without patrol, `0.792` immediately after (`0.88 * 0.9`), and back to `0.88` on day 9 after the seven-day window expired.
- Patrol id `PATROL-${site}-${year}-${day}` is returned in tool data and the call is idempotent-safe at the dispatcher (idempotency key combines callId and content hash per `lat.md/tools.md#Agent tools#Dispatcher sessions`).
- Patrol costs are bounded and reject insufficient funds like other security actions (`src/farmbench/engine/farm-security.ts:196-199`).

## What is broken or missing now

- The patrol is farm-wide: `siteId` is stored only in the id string and the memo, never consulted by the deterrence factor (`src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:329-353`). A "patrol at the exposed field" and a patrol at any arbitrary label have identical value.
- There is no way to see the remaining patrol window through a tool. `get_security_status` returns controls, alarms, open alarms and the factor only (`src/farmbench/tools/registry/farm-security.ts:117-122`); the agent must infer recency from the factor and its own memory of which day it patrolled.
- No notice or alert fires when the clock expires. The factor simply reverts (verified day 9), so an agent that relies on notifications will not know to re-patrol before a theft night.
- At $12/patrol, seven-day coverage across a 365-day season costs about $4,380/year for a maximum single-event saving of $25 * factor (see [Stage 7](07-profit.md)). The mechanic works but the cadence the persona is asked to run is not economical.

Fixes are in [findings-and-fixes.md](findings-and-fixes.md), FS-04 and FS-07.
