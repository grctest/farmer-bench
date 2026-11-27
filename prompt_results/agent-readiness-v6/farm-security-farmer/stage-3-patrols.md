# Stage 3: Patrols — farm-security farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — paid patrols work and decay observably, but the seven-day clock is farm-wide, not per site.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Paid labour/cash posting | `runSecurityPatrol` `farm-security.ts:247-280` → `paySecurity` `:259-264` | source-verified | pass |
| Seven-day clock | stamp `lastPatrolYearIndex/Day` `:274-275`; `theftDeterrenceFactor` `sincePatrol<=7` `:446-452`; `patrolDaysRemaining` `:491-492` | source-verified | pass |
| Site scope vs farm-wide | `siteId` only used to validate site and in memo/id (`:252,258,263`); stamp is top-level single pair → farm-wide | source-verified | **gap (F1)** |
| Repeat calls | same-day repeat rewrites stamp and pays again (no same-tick guard found) | source-verified | pass with cost |
| Observable decay | `patrolDaysRemaining` in status; alert enabling tools via `securityAlerts` | source-verified | pass |

## Complete trace
- **Tool**: `run_security_patrol` (operations, M/A/E).
- **Engine**: cash posting + global stamp.
- **Night**: `theftNight` reads `theftDeterrenceFactor(next)` (`transfers-night.ts:173`) which reads global stamp.
