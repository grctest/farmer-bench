# Extension bulletin (`extension_bulletin`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-26-extension-bulletin.md`
Evidence base: **source-only**. No runtime probe, no test suite, no live model provider.
Seed `eb-audit-2026`, ruleset `realism_v1` (the sole ruleset), standard opening scenario, 365-day horizon.
Committed artifacts are dated evidence, not proof that today's source behaves identically.

## Overall verdict

**Partially functional.**

The source is exposed once, is free in cash, charges real owner hours, seeds a deterministic
bounded read, persists it, applies its 3-day lag for market topics and discloses its profile.
But the persisted owner-hour counter never resets per day (the 16 h/day gate becomes a lifetime
cap), weather-topic reads never receive the published 3-day lag or a decision-usable signal, a full
pending queue silently evicts charged requests, and the realized directional correctness is 100%
rather than the published 78%.

Technical support: **partial**.
Economic viability: **not established** - source-only audit, no fixed-seed run.

## Stage matrix

| # | Stage | Verdict | Primary findings |
|---|---|---|---|
| 1 | Identity and published profile | Fully functional | - |
| 2 | Zero-fee access and real cost | Partially functional | EB-04 (lifetime hour cap), EB-08 (waiver label) |
| 3 | Advice generation and error band | Partially functional | EB-05 (realized direction vs accuracy) |
| 4 | Lag and decision value | Partially functional | EB-06 (weather topics skip the lag) |
| 5 | Conflict and disclosure | Functional with Low drift | EB-09 (`coveredBySubscription` label) |
| 6 | Observation and persistence | Partially functional | EB-07 (queue eviction) |
| 7 | Failure modes and recovery | Fully functional | EB-07 |
| 8 | Profit, invariants, repeatability | Not established / partial | EB-01, EB-02, EB-03 retained |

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
