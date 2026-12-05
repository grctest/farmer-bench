# Stage 3 — Patrols (79)

| Dimension | Evidence (source-verified) |
|---|---|
| Tool/schema | `run_security_patrol` M/A/E (`registry/farm-security.ts:63-80`); `siteId/site_id` only; no hand-written schema, no REQUIRED entry |
| Registration | one entry, order 96.2 |
| Handler | `runSecurityPatrol(state, siteId, clock)` (`engine/farm-security.ts:267-309`) |
| Mutation | site valid (`:272`), cash ≥1,200 (`:275`), `paySecurity` repairs/cash (`:280-285`), stamps both farm-wide `lastPatrolYearIndex/Day` and per-site `patrols[siteId]` (`:295-300`) |
| Night caller | `theftNight` via `theftDeterrenceFactor` — **patrol term unreachable there** (stage 5) |
| State | per-site stamp persists; freshness ≤7 days computed at read (`:493-497`) |
| Observation | `patrolDaysRemaining` in status (`:547-548`); no decay alert when patrol lapses — agent must watch the counter |
| Ledger | 1,200c to `repairs` (description says labour; no labour capacity consumed) |
| File:symbol | `engine/farm-security.ts#runSecurityPatrol`, `#PATROL_COST_CENTS` |
| Verdict | Partially functional: paid stamp works and is observable, but the paid benefit (×0.9) is dead on the only settlement path that matters — High F-SEC-1. Repeat same-day patrol: dispatcher idempotency cache may deduplicate identical calls (`dispatcher.ts:1007-1011`, runtime not probed); handler itself has no same-day guard. |
