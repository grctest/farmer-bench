# 03 — Patrols

Goal: pay for a patrol, refresh the seven-day deterrence clock, and observe its decay; confirm site scope and repeatability.

**Post-remediation status (2026-12-31): Functional.** The theft event carries a deterministic site and the deterrence factor is site-scoped (FS-4); a patrol at site A leaves site B unchanged.

**Original stage verdict (pre-remediation, 2026-12-29): Functional as a paid clock refresh; site scope is not honoured by the theft path (FS-4).**

## Trace

| Element | Value |
|---|---|
| Tool | `run_security_patrol` (order 96.2, domain `operations`, phase `M/A/E`) |
| Registry | `farmSecurityToolEntries` (`registry/farm-security.ts`) |
| Provider schema | properties include `site`/`site_id`/`site_kind` + `action` + common keys; `siteId`/`site_id` accepted at dispatch via `TOOL_ARG_ALIASES` |
| Handler | inline `invoke` → `runSecurityPatrol(state, siteId, state.clock)` |
| Engine | `src/farmbench/engine/farm-security.ts#runSecurityPatrol` (line 278) |
| Cost | `PATROL_COST_CENTS = 1_200` (line 73), posted `repairs` debit / `cash` credit through `paySecurity` |
| Persisted state | `security.patrols[siteId] = { yearIndex, day }`; also `lastPatrolYearIndex`/`lastPatrolDay` |
| ID | deterministic `PATROL-<site>-<year>-<day>` (not stored, no collision surface) |
| Effect | one fresh patrol multiplies the loss factor by `0.9` (`patrolShare`), when `0 <= now - stamp <= 7` |
| Alert / observation | `patrolDaysRemaining` in `securityStatusView` (7 − elapsed, floored at 0) and observation `securityStatus` |

## Scope and repeat behaviour

- Site validation uses the same `isValidSecuritySite` gate (`UNKNOWN_SITE`).
- Each call charges 1,200c again; there is no same-day dedupe — a repeated patrol is a repeated paid refresh (no economic exploit, since it only costs).
- The seven-day clock is absolute crop-year days (`yearIndex*365 + day`); an elapsed > 7 stamp gives `patrolShare = 1` (decay is observable via `patrolDaysRemaining`).
- **FS-4 (Medium):** `theftNight` calls `theftDeterrenceFactor(next)` with no site (`transfers-night.ts:227`). `theftDeterrenceBreakdown` therefore uses `lastPatrolYearIndex/lastPatrolDay`, so the most recent patrol on *any* site sets the 0.9 share for the whole farm. The per-site `patrols[siteId]` map is only used when a caller passes `siteId`, which neither the theft path nor the observation does. A patrol at site A still protects site B.
- The theft event carries no `siteId`, so a per-site theft path cannot be expressed without a state/event change.

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | pass | single entry, not placeholder |
| Reachable | pass | `M/A/E`, no predicate; cash check against 1,200c |
| Executed | pass | validation → handler → `runSecurityPatrol` → state + ledger |
| Effective | partial | factor changes (0.9) and `theftNight` consumes it — but farm-wide only (FS-4) |
| Observable | pass | `patrolDaysRemaining`, `theftDeterrenceFactors.patrolShare` |
| Settled/durable | pass | repairs debit/cash credit once; survives tick/year boundary |
| Repeatable | pass | repeat call refreshes; rejected on bad site or insufficient funds |
| Economical | **fail** | 1,200c to avoid at most 250c of a 2,500c loss (10%) per window — see FS-2 |

Evidence class: **source-verified**.
