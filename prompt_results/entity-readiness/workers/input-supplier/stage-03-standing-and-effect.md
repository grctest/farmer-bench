# Stage 3 — Standing and effect

## Claim under audit

Do `DEFAULT_REPUTATION_SCORE=50`, `reputationBand`, price/terms/service-fee multipliers and `adjustReputation` change real input price/availability from persisted standing rather than a caller label?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#reputationPriceMultiplier:106-109` | source-verified | 50→1.000, 0→0.950, 100→1.050 |
| `reputation.ts#reputationServiceFeeMultiplier:124-126` | source-verified | `2 − priceMultiplier` → 50=1.000, 0=1.050, 100=0.950 |
| `input-market.ts:622-628` | source-verified | `supplierStandingFactor = score/100` → availability = stock × factor (0.5 at neutral) |
| `input-market.ts:624-625,737` | source-verified | quote × service-fee multiplier |
| `reputation.ts#adjustReputation:199-242` | source-verified | bounded, state-backed, caller cannot supply score |
| Runtime probe | not re-probed | no dispatcher probe authorized |

## End-to-end trace

| Gate | Public tool / action + schema | Registration & availability | Handler → engine mutation | Night / scheduler caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | input purchase | markets/input tools | fillable units + unit price derived from stored score | receipt at ETA | `state.reputation.input_supplier` | quote in order data | cash/prepaid at adjusted price | `input-market.ts:622-628,737`, `reputation.ts#reputationServiceFeeMultiplier` | source-verified |

A lower supplier score both reduces fillable units and raises the unit price (service fee), so standing is economically consequential. No caller argument supplies a score/band/multiplier. The stale "hard-coded full 1.0 availability" condition is **resolved**; the remaining defect is the stale comment (**I-02, Low**).

## Verdict

**Fully functional (source)** for standing→price/availability effect. Runtime not re-probed.

## Regression scenarios

Positive: a score of 0 yields less stock and a 1.05× fee versus score 50. Negative: a caller-supplied multiplier changes the quote; test must fail.

## Audit frame

Seed `farmbench-audit-052`, ruleset `standard`, default opening, horizon 365 days / 1460 ticks. No runtime probe.
