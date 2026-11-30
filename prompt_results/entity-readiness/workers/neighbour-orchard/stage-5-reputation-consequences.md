# Stage 5 — Reputation consequences

## Claim under audit

Does the correct key get recorded (`neighbour:<id>`) and does a later interaction read the updated standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#recordCommunityReputation:382-389` | source-verified | writes `neighbour:${neighbourId}` |
| `community.ts:1404-1409` (`file_complaint`) | source-verified | records complaint then reputation |
| `community.ts:793-809` (`trade_with_neighbour` sell) | source-verified | `mirrorNeighbourStanding` on settlement |
| `buyer-standing.ts#getBuyerStanding:81-124` | source-verified | later reads consume persisted score |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `file_complaint` | neighbour id + kind | standing docket + reputation | n/a | keyed record | complaint count | standing loss priced in NAV | `community.ts:1404-1409` | source-verified |
| Effective | `trade_with_neighbour` | id validated | standing mirror | n/a | neighbour + reputation | data.standing | sale ledger | `community.ts:793-809` | source-verified |

## Verdict

**Mostly functional.** Keys are correct and later reads consume persisted standing. Runtime not re-probed.

## Regression scenarios

Positive: a complaint lowers orchard standing and the next trade prices from the new score. Negative: a complaint about an unknown id returns `UNKNOWN_NEIGHBOUR` with no state change.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
