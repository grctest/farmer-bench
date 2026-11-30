# Stage 3 — Standing and effect

## Claim under audit

Do the published standing multipliers change real price/terms from the town's persisted standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#reputationPriceMultiplier:106-109`, `#reputationTermsMultiplier:112-114` | source-verified | 50 → 1.000 on both; bounded 0..100 |
| `buyer-standing.ts#getBuyerStanding:81-124` | source-verified | state-derived price/terms |
| `community.ts#communityStandingMultiplier:130` | source-verified | 0.95 + standing/1000 for neighbour trade |
| `scoring.ts:399-422` | source-verified | neighbour standing priced in NAV (NB-03) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `trade_with_neighbour` / `donate` | price from standing | gift/trade, standing delta | n/a | reputation persisted | data | NAV priced standing | `community.ts:130`, `:750-756` | source-verified |
| Disclosure | NAV split | absent | — | n/a | — | not disclosed | wrong description | `community.ts:362` | source-verified (gap) |

## Verdict

**Mostly functional.** Multipliers are real and state-derived; caller cannot forge a band. **NB-03** remains. Runtime not re-probed.

## Regression scenarios

Positive: lower town standing lowers a neighbour-sale price. Negative: a caller-supplied `standing`/`band` is ignored.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `NB-03`. No runtime provider or full suite was run.
