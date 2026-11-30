# Stage 1 — Identity and catalog

## Claim under audit

Is `neighbour-creek` a real catalog entity (water body, 0.4 km south, `water_body:true`) with a persisted neighbour/reputation record?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `catalog/data/community/neighbours.json` | source-verified | `neighbour-creek`: `kind:'water_body'`, `distance_km:0.4`, `bearing:'south'`, `water_body:true`, `standing:50` |
| `community.ts#findNeighbour:222-227`, `#communityReport:382-428` | source-verified | resolves id, publishes waterBody flag and distance |
| `reputation.ts#COUNTERPARTY:18-42`, `#recordCommunityReputation:382-389` | source-verified | `neighbour:<id>` persisted keys |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_community` | single entry | read-only | n/a | `neighbours[]` | waterBody + 0.4 km south | standing priced in NAV | `community.ts#communityToolEntries` | source-verified |
| Reachable | `trade_with_neighbour {neighbourId}` | no kind gate | priced trade | n/a | reputation | — | sale ledger | `community.ts:730-760` | source-verified |

## Verdict

**Fully functional** for identity and persistence. Runtime not re-probed.

## Regression scenarios

Positive: `get_community` lists Cedar Creek as a water body 0.4 km south. Negative: unknown id returns `UNKNOWN_NEIGHBOUR`.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
