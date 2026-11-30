# Stage 3 — Standing and effect

## Claim under audit

Do the published standing multipliers change real price/terms from `neighbour-creek`'s persisted standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#reputationPriceMultiplier:106-109`, `#reputationTermsMultiplier:112-114` | source-verified | 50 → 1.000 on both; bounded 0..100 |
| `reputation.ts#adjustReputation:199-242` | source-verified | deterministic, state-backed |
| `buyer-standing.ts#getBuyerStanding:81-124` | source-verified | later reads consume persisted score |
| `scoring.ts:399-422` | source-verified | neighbour standing priced in NAV (NB-03) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `trade_with_neighbour` | price from standing | unitPrice × qty | n/a | reputation persisted | data.price | sale ledger | `community.ts:750-756` | source-verified |
| Disclosure | NAV split | absent | — | n/a | — | not disclosed | wrong description | `community.ts:362` | source-verified (gap) |

## Verdict

**Mostly functional.** Multipliers are real and state-derived; caller cannot forge a band. **NB-03** disclosure gap remains. Runtime not re-probed.

## Regression scenarios

Positive: lower creek standing lowers a neighbour-sale price. Negative: a caller-supplied `standing`/`band` is ignored.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `NB-03`. No runtime provider or full suite was run.
