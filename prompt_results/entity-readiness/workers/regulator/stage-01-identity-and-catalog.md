# Stage 1 — Identity and catalog

## Claim under audit

Is `COUNTERPARTY.regulator` a real, pre-seeded reputation key for violations and inspections?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#COUNTERPARTY:18-42` | source-verified | `regulator:'regulator'` at `:37` |
| `reputation.ts#createReputationState` | source-verified | pre-seeds all counterparties at neutral 50 |
| `reputation.ts#recordViolationReputation:270-293` | source-verified | keyed marks with −12/−4 hits |
| `compliance.ts:369,489`, `compliance-night.ts:119` | source-verified | violation writers reference regulator |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | reputation key | pre-seeded | violation writers | Night compliance pass | `state.reputation` | generic slice | price/terms factor | `reputation.ts:37`, `buyer-standing.ts:60-72` | source-verified |
| Reachable | compliance tools | filing obligations | record violation | Night sweep | marks persisted | notices | standing hit | `compliance.ts:369` | source-verified |

## Verdict

**Fully functional** for identity, seeding and writers. Runtime not re-probed.

## Regression scenarios

Positive: a seeded run starts with regulator score 50. Negative: an unknown counterparty id never injects a regulator score.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `POLLUTION_RIDER_PREMIUM_RATE`, `REPUTATION_TRUSTED_MIN_SCORE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
