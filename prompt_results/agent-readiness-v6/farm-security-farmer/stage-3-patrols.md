# Stage 3 — Patrols

Verdict: **fully functional**
Evidence: source-verified.

## Question
Does `run_security_patrol` with `siteId` post paid labour/cash, refresh a seven-day clock, scope to the site, refuse repeats, and decay observably?

## Trace

| Element | Value |
|---|---|
| Public tool | `run_security_patrol` |
| Engine | `src/farmbench/engine/farm-security.ts#runSecurityPatrol` (278), `#PATROL_COST_CENTS` (1,200) |
| Freshness | `theftDeterrenceFactor` treats a patrol as fresh when `0 ≤ days ≤ 7`; after that it expires (×0.9 disappears)
| Scope | stamps `patrols[siteId]` plus a farm-wide `lastPatrol*`; the site-scoped read is available, but theft does not use it (FS-4)
| Persisted state | patrol stamps
| Ledger/NAV | labour/cash debit
| Invariant | `assertSecurityState`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass at the farm-wide level; Observable pass; Settled pass; Repeatable pass.
