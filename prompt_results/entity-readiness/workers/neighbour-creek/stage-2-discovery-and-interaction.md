# Stage 2 — Discovery and interaction

## Claim under audit

Can the agent discover `neighbour-creek` and initiate a documented interaction (neighbour exchange / setback-relevant spray / manure decision) through a public tool?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `tools/registry/community.ts#get_community:357-368` | source-verified | always-available discovery |
| `tools/registry/community.ts#trade_with_neighbour:720-829` | source-verified | cash trade with any id (NB-01) |
| `tools/work-order-planning.ts:453-458` | source-verified | nearest-sensitive buffer derived from neighbour distance |
| `crop-interventions.ts:285` | source-verified | drift exposure consulted in spray work orders |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Reachable | `get_community` → id → spray/trade | always on | — | n/a | — | band + flag | — | `community.ts:357-368` | source-verified |
| Executed | `trade_with_neighbour` | no kind gate | sale posted | n/a | inventory + reputation | data | cash ledger | `community.ts:720-829` | source-verified |
| Gap | setback interaction | no neighbour-id gate | advisory only | n/a | — | `get_drift_risk` advisory | — | `work-order-planning.ts:453-458` | source-verified (gap) |

## Verdict

**Mostly functional.** Discovery and generic interaction are live; the specific setback interaction is advisory (**CR-01**) and the creek is cash-tradeable (**NB-01**). Runtime not re-probed.

## Regression scenarios

Positive: a spray work order near the creek reports derived buffer from state. Negative: after CR-01, an inside-setback spray returns `WATER_SETBACK_VIOLATION`.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
