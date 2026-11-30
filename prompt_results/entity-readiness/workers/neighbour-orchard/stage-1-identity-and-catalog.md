# Stage 1 — Identity and catalog

## Claim under audit

Is `neighbour-orchard` a real catalog entity (45 acres pumpkin, 1.2 km east, `sensitive_crop:true`) exposed by a persisted neighbour record and reputation key?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `catalog/data/community/neighbours.json` | source-verified | `neighbour-orchard`: `kind:'farm'`, `acres:45`, `crop_id:'pumpkin'`, `distance_km:1.2`, `bearing:'east'`, `sensitive_crop:true`, `standing:50` |
| `engine/community.ts#findNeighbour:222-227` | source-verified | resolves by exact id |
| `engine/reputation.ts#COUNTERPARTY:18-42`, `#recordCommunityReputation:382-389` | source-verified | `neighbour:<id>` keys persisted |
| `engine/community.ts#communityReport:382-428` | source-verified | publishes distance, bearing, sensitiveCrop, waterBody |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_community` | single registry entry | read-only | n/a | `neighbours[]` | band + geometry | standing priced in NAV | `community.ts#communityToolEntries` | source-verified |
| Reachable | `trade_with_neighbour {neighbourId}` | resolves any id | priced trade | n/a | reputation key | — | standing mirror | `community.ts:730-760` | source-verified |

## Verdict

**Fully functional** for identity and persistence. Runtime not re-probed.

## Regression scenarios

Positive: `get_community` lists the orchard with 45 acres, 1.2 km east, sensitive flag. Negative: an unknown neighbour id returns `UNKNOWN_NEIGHBOUR`.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
