# Stage 3 — Standing and effect

## Claim under audit

Do `DEFAULT_REPUTATION_SCORE=50`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier` and `adjustReputation` change real price/terms from persisted standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#reputationPriceMultiplier:106-109` | source-verified | `0.95 + score/1000` → 50=1.000, 0=0.950, 100=1.050 |
| `reputation.ts#reputationTermsMultiplier:112-114` | source-verified | `0.9 + score/500` → 50=1.000, 0=0.900, 100=1.100 |
| `reputation.ts#adjustReputation:199-242` | source-verified | bounded, deterministic, state-backed |
| `buyer-standing.ts#getBuyerStanding:81-124` | source-verified | blends reputation + delivery standing + regulator factor |
| `scoring.ts:399-422` | source-verified | neighbour standing priced in NAV; donated points neutralized (NB-03) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `trade_with_neighbour` | price from standing | unitPrice × quantity | n/a | reputation persisted | data includes price | sale ledger | `community.ts:750-756` | source-verified |
| Effective | `get_community` | band from standing | read-only | n/a | — | band disclosed | NAV line priced | `community.ts#communityReport` | source-verified |
| Disclosure | NAV split | n/a | — | n/a | — | no donated/priced split | wrong description | `community.ts:362`, `scoring.ts:410-420` | source-verified (gap) |

## Verdict

**Mostly functional.** Price/term math is real and state-derived; caller cannot forge a band. Disclosure gap is **NB-03**. Runtime not re-probed.

## Regression scenarios

Positive: a score of 0 yields a lower neighbour price than 50. Negative: a caller-supplied `standing`/`band` argument is ignored; test must confirm no effect.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `NB-03`. No runtime provider or full suite was run.
