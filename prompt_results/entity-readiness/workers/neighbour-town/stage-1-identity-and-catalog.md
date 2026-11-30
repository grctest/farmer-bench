# Stage 1 — Identity and catalog

## Claim under audit

Is `neighbour-town` a real catalog entity (town, 2.5 km south, `DONATION_COUNTERPARTY_KINDS` member) with persisted standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `catalog/data/community/neighbours.json` | source-verified | `neighbour-town`: `kind:'town'`, `distance_km:2.5`, `bearing:'south'`, `standing:50` |
| `community.ts#DONATION_COUNTERPARTY_KINDS:88-91` | source-verified | `town` included |
| `community.ts#counterpartyKindForNeighbour:100-106` | source-verified | town → `community` donation class |
| `community.ts#findNeighbour:222-227`, `#communityReport:382-428` | source-verified | id resolvable, geometry published |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `get_community`, `donate` | entries in `communityToolEntries` | read / state transition | n/a | `neighbours[]` | band + 2.5 km south | standing priced in NAV | `community.ts:357-368`, `:1200+` | source-verified |
| Reachable | `donate {neighbourId}` | kind gate at `:173` | gift accepted | n/a | intake + reputation | band | standing gain | `community.ts:173-183` | source-verified |

## Verdict

**Fully functional** for identity and donation eligibility. Runtime not re-probed.

## Regression scenarios

Positive: `get_community` lists Milltown 2.5 km south and `donate` accepts the town. Negative: unknown id returns `UNKNOWN_NEIGHBOUR`.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
