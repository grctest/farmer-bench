# Stage 2 — Discovery and interaction

## Claim under audit

Can the agent discover regulator consequences and initiate a compliance interaction through public tools?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `compliance.ts#sweepComplianceFilings` | source-verified | Night filing sweep with notices |
| `compliance.ts:369,489` | source-verified | violation reputation on late filing / application records |
| `observe-views.ts:754-763` | source-verified | generic counterparty slice (no regulator row — R-02) |
| `buyer-standing.ts#regulatorComplianceFactor:60-72` | source-verified | regulator score influences every buyer quote |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Reachable | compliance/filing tools | obligations present | filing or violation | Night sweep | reputation + notices | notice | price factor shifts | `compliance.ts:369` | source-verified |
| Gap | regulator dashboard | no regulator slice | read-only | n/a | — | notice only | — | `observe-views.ts:754-763` | source-verified (gap) |

## Verdict

**Mostly functional.** Interaction and consequences are live; no regulator-specific discovery row (**R-02**). Runtime not re-probed.

## Regression scenarios

Positive: a late filing lowers regulator score and subsequent buyer quotes. Negative: after R-02, observation surfaces a regulator row with next enabling tool.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `POLLUTION_RIDER_PREMIUM_RATE`, `REPUTATION_TRUSTED_MIN_SCORE`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
