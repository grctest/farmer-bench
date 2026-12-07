# Stage 3 - Patrols

Goal: trace `run_security_patrol` with `siteId`; verify paid labour/cash
posting, the seven-day clock, site scope versus farm-wide state, repeat calls
and observable decay.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | One entry, phase `M/A/E`, operations (`registry/farm-security.ts:63-80`) |
| Reachable | Pass | Valid site and cash |
| Executed | Pass | `runSecurityPatrol` posts cash and stamps `patrols[siteId]` (`farm-security.ts:267-309`) |
| Effective | **Fail** | The theft path never passes a site, so no patrol is ever credited |
| Observable/recoverable | Partial | Status shows recency, but the displayed factor does not include it when no site is passed |
| Settled/durable | Pass | `patrols` and `lastPatrol` persist |
| Repeatable/economical | Partial | Repeat calls recharge each time |

## Trace

- Tool/schema: `run_security_patrol`, `siteId`/`site_id`
  (`registry/farm-security.ts:72-77`).
- Handler: `runSecurityPatrol` (`farm-security.ts:267`).
- Cost: `PATROL_COST_CENTS = 1200` posted to repairs/cash (`:66`, `:280-285`).
- Stamps: `lastPatrolYearIndex/Day` and `patrols[siteId]` (`:295-300`).
- Consumption: `theftDeterrenceFactor(state, siteId)` multiplies by 0.9 only
  when `siteId !== undefined` and the site patrol is within 7 days
  (`:493-500`). `theftNight` calls `theftDeterrenceFactor(next)` with no site
  (`src/farmbench/engine/finance/transfers-night.ts:179`), so `patrolled` is
  always false and the patrol credit never applies.
- Source symbols: `#runSecurityPatrol`, `#theftDeterrenceFactor`,
  `src/farmbench/engine/finance/transfers-night.ts#theftNight`.
- Evidence class: source-verified.

## Notes

- The tool description says "A fresh patrol lowers realized theft loss for
  seven days" (`registry/farm-security.ts:71`), which the theft path does not
  honor. The carried F1 ("a patrol at site A protects site B") understates
  this: with no site argument, a patrol at any site protects nothing. That is
  finding S1.
