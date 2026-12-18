# Neighbour coffee free advice source - entity readiness audit (`neighbour_coffee`)

Audit of the `neighbour_coffee` advice source end to end: identity, zero-fee access, owner-hour and lag
cost, seeded noisy generation, conflict disclosure, persistence, failure modes and repeatability.

## Verdicts

| Dimension | Verdict | Basis |
|---|---|---|
| Overall | **Partially functional** | The source is registered once, reachable in every interactive phase, executes, persists and observes; but the owner-hour budget freezes for the rest of the run, the published lag is not applied to half the supported topics, the published accuracy is not a directional probability, and crop-scoped same-day reads collide. |
| Technical support | **Partially functional** | Exposed / Reachable / Executed pass; Effective passes only for the seven market topics and only through bounded rails; Observable and Settled pass with caveats; Repeatable fails at the source level after at most 64 reads. |
| Economic viability | **Not verifiable** (no runtime probe authorised) | Source-proven: 0 cash per read, 0.25 owner-hours per read, a run-lifetime 16-hour advice budget, and a bounded but one-sided positive spot-sale multiplier. No committed 365-day neighbour-coffee artifact exists, so profitability is not claimed either way. |

No live model provider, test suite, check chain or dispatcher probe was run. Every runtime statement below
is marked **not re-probed**.

## Recorded reasoning run

| Knob | Value |
|---|---|
| Seed | `farmbench-audit-neighbour-coffee-2026` (recorded for any future probe; single-seed results never establish entity profitability) |
| Ruleset | `realism_v1` (the only ruleset resolved by `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` - `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`, difficulty `standard` (10,000,000 cents fallback capital) |
| Horizon | 365 days / 1,460 ticks (one crop year; second-season reasoning is described as year 2 arithmetic, not run) |
| Evidence classes used | `source-verified`; `historical` only for prior-report reconciliation; no `runtime-probed`; no `committed-artifact` specific to this entity |

## Documents

| # | Stage | Document | Verdict |
|---|---|---|---|
| 1 | Identity and published profile | [01-identity-and-published-profile.md](01-identity-and-published-profile.md) | Pass |
| 2 | Zero-fee access and real cost | [02-zero-fee-access-and-real-cost.md](02-zero-fee-access-and-real-cost.md) | Partial |
| 3 | Advice generation and error band | [03-advice-generation-and-error-band.md](03-advice-generation-and-error-band.md) | Partial |
| 4 | Lag and decision value | [04-lag-and-decision-value.md](04-lag-and-decision-value.md) | Partial |
| 5 | Conflict and disclosure | [05-conflict-and-disclosure.md](05-conflict-and-disclosure.md) | Pass |
| 6 | Observation and persistence | [06-observation-and-persistence.md](06-observation-and-persistence.md) | Pass with caveats |
| 7 | Failure modes and recovery | [07-failure-modes-and-recovery.md](07-failure-modes-and-recovery.md) | Partial |
| 8 | Profit, invariants and repeatability | [08-profit-invariants-repeatability.md](08-profit-invariants-repeatability.md) | Not verifiable |

Cross-cutting fix list: [findings-and-fixes.md](findings-and-fixes.md).
Method, evidence classes and limits: [verification.md](verification.md).

## Finding counts

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 5 | NC-04, NC-07, NC-08, NC-09, NC-10 |
| Medium | 2 | NC-11, NC-12 |
| Low | 10 | NC-13, NC-14, NC-15, NC-16, NC-17, NC-18, NC-19, NC-20, NC-21, NC-22 |

## Three most important findings

1. **NC-04 (High)** - `adviceOwnerHoursToday` is a run-lifetime counter that no day or year boundary
   resets, so after at most 64 free reads the 16-hour check refuses every further `get_advice` call for the
   rest of the run.
2. **NC-07 (High)** - `accuracy` is published as the probability a read is directionally right, but the
   live noise bound is too small to ever flip the sign of a non-zero truth, so realised direction is 100%
   right for every source while the agent is told 55%.
3. **NC-10 (High)** - the published 1-day lag only schedules a delivered signal for the seven market
   topics; for `neighbour_coffee` weather and equipment topics the read is permanently
   `decisionUsable: false` and no later signal ever arrives.

## Scope

Single source only: `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` row `neighbour_coffee`
(accuracy 0.55, bias 0.08, 0 cents, 1-day lag, 0.25 owner-hours, `sellsRecommendation: false`). Crops,
markets and subscriptions are audited only where an advice read depends on them.
