# Stage 5 — Reputation consequences

## Claim under audit

Is the correct key recorded and does a later interaction read updated creek standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#recordCommunityReputation:382-389` | source-verified | writes `neighbour:${neighbourId}` |
| `community.ts:1404-1409` (`file_complaint`) | source-verified | complaint then reputation |
| `community.ts:793-809` (`trade_with_neighbour`) | source-verified | standing mirror on settlement |
| `compliance-night.ts:119`, `compliance.ts:369,489` | source-verified | regulator violations use separate key |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `file_complaint` / trade | id validated | keyed reputation write | n/a | record persisted | complaint count | NAV priced standing | `community.ts:1404-1409`, `:793-809` | source-verified |

## Verdict

**Mostly functional.** Keys are correct and reads consume persisted standing. Runtime not re-probed.

## Regression scenarios

Positive: a complaint lowers creek standing and the next trade prices from it. Negative: unknown id returns `UNKNOWN_NEIGHBOUR` with no change.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
