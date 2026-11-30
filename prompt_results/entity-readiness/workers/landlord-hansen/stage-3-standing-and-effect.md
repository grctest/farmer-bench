# Stage 3 — Standing and effect

## Claim under audit

Do `DEFAULT_REPUTATION_SCORE=50`, the band/multiplier helpers and `adjustReputation` change real price/terms from the named lessor's persisted standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#reputationPriceMultiplier:106-109`, `#reputationTermsMultiplier:112-114` | source-verified | 50 → 1.000 on both; bounded 0..100 |
| `lease-engine.ts:1230,1499` | source-verified | named key adjusted on lease standing/expiry |
| `scoring.ts:426-429` | source-verified | named lessor key priced in NAV |
| `advanced-systems.ts:386-388` | source-verified | negotiation uses generic key (LH-01) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `renegotiate_lease` | named key | standing delta + rent terms | Night expiry pass | reputation | terms | NAV priced | `lease-engine.ts:1230`, `scoring.ts:426` | source-verified |
| Gap | `open_negotiation` | generic key | wrong score | n/a | — | band from generic | wrong terms | `advanced-systems.ts:386-388` | source-verified (gap) |

## Verdict

**Partially functional.** Standing is persisted and consequential for leases/NAV but not for negotiation opening (**LH-01**). Runtime not re-probed.

## Regression scenarios

Positive: named-lessor score 60 shifts a negotiation's terms after LH-01. Negative: no lease history resolves to neutral 50, explicitly reported.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LH-01`. No runtime provider or full suite was run.
