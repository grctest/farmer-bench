# Neighbour coffee (`neighbour_coffee`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-25-neighbour-coffee.md`
Evidence base: **source-only**. No runtime probe, no test suite, no live model provider.
Seed `nc-audit-2026`, ruleset `realism_v1` (the sole ruleset), standard opening scenario, 365-day horizon.
All committed artifacts are dated evidence, not proof that today's source behaves identically.

## Overall verdict

**Partially functional.**

The source is exposed once, is genuinely free in cash, charges real owner hours, seeds a
deterministic bounded read, persists it, stages a lagged decision signal for market topics, and
discloses its profile. But the persisted owner-hour counter never resets per day (the 16 h/day
gate silently becomes a lifetime cap), weather-topic reads from this source never receive the
published 1-day lag or a decision-usable signal, a full pending queue silently evicts charged
requests, and the realized directional correctness of every read is 100%, not the published 55%.

Technical support: **partial** - the market-topic read -> lag -> delivered signal -> sale gate
chain is wired; the owner-hour gate and weather-topic lag are defective.
Economic viability: **not established** - source-only audit; a free-but-biased rumour source has
no directly measurable profit, and no fixed-seed run was executed.

## Stage matrix

| # | Stage | Verdict | Primary findings |
|---|---|---|---|
| 1 | Identity and published profile | Fully functional | - |
| 2 | Zero-fee access and real cost | Partially functional | NC-04 (lifetime hour cap), NC-08 (waiver label) |
| 3 | Advice generation and error band | Partially functional | NC-07 (realized direction vs accuracy) |
| 4 | Lag and decision value | Partially functional | NC-05 (weather topics skip the lag) |
| 5 | Conflict and disclosure | Functional with Low drift | NC-09 (`coveredBySubscription` label) |
| 6 | Observation and persistence | Partially functional | NC-06 (queue eviction) |
| 7 | Failure modes and recovery | Fully functional | NC-06 |
| 8 | Profit, invariants, repeatability | Not established / partial | NC-01, NC-02, NC-03 retained |

Findings: **2 High, 5 Medium, 2 Low**. Details in [findings-and-fixes.md](findings-and-fixes.md);
method and evidence classes in [verification.md](verification.md).

## Stage documents

1. [01-identity-and-profile.md](01-identity-and-profile.md)
2. [02-zero-fee-access-and-cost.md](02-zero-fee-access-and-cost.md)
3. [03-advice-generation-and-error-band.md](03-advice-generation-and-error-band.md)
4. [04-lag-and-decision-value.md](04-lag-and-decision-value.md)
5. [05-conflict-and-disclosure.md](05-conflict-and-disclosure.md)
6. [06-observation-and-persistence.md](06-observation-and-persistence.md)
7. [07-failure-modes-and-recovery.md](07-failure-modes-and-recovery.md)
8. [08-profit-invariants-repeatability.md](08-profit-invariants-repeatability.md)
