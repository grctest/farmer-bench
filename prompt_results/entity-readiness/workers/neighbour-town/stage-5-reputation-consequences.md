# Stage 5 — Reputation consequences

## Claim under audit

Is the correct key recorded and does a later interaction read updated town standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#recordCommunityReputation:382-389` | source-verified | writes `neighbour:${neighbourId}` |
| `community.ts:1404-1409` (`file_complaint`) | source-verified | complaint then reputation |
| `community.ts:793-809` (`trade_with_neighbour`) | source-verified | standing mirror on settlement |
| `donate` → `commitDonation` (`community.ts:218-260`) | source-verified | donation points persisted for neighbour |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `file_complaint` / `donate` / trade | id validated | keyed reputation / points | n/a | record persisted | complaint count / band | NAV priced standing | `community.ts:1404-1409`, `:218-260` | source-verified |

## Verdict

**Mostly functional.** Keys are correct and later reads consume persisted standing. Runtime not re-probed.

## Regression scenarios

Positive: a donation raises town standing and a later trade prices from it. Negative: unknown id returns `UNKNOWN_NEIGHBOUR` with no change.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
