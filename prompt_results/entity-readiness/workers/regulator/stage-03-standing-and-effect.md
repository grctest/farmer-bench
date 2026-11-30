# Stage 3 — Standing and effect

## Claim under audit

Does regulator standing change real price and terms from persisted state rather than a caller label?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `buyer-standing.ts#REGULATOR_COMPLIANCE_WEIGHT:60` | source-verified | 0.25 |
| `buyer-standing.ts#regulatorComplianceFactor:63-72` | source-verified | `1 + (price-1)*0.25` from regulator score |
| `buyer-standing.ts:100,112,115` | source-verified | applied to price and terms of every buyer |
| `reputation.ts#reputationPriceMultiplier:106-109` | source-verified | neutral 50 → factor exactly 1 (no golden drift) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | any priced sale | buyer standing resolver | adjusted price/terms | n/a | regulator score persisted | quote in data | sale ledger | `buyer-standing.ts:100-116` | source-verified |
| Caller control | score/band args | ignored | derived from state | n/a | — | — | no caller label | `reputation.ts:199-242` | source-verified |

## Verdict

**Mostly functional.** Price and term effects are real and bounded. Runtime not re-probed.

## Regression scenarios

Positive: regulator score 0 lowers every buyer's price/terms multiplier. Negative: a forged `relationshipScore`/band argument does not change multipliers.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `POLLUTION_RIDER_PREMIUM_RATE`, `REPUTATION_TRUSTED_MIN_SCORE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
