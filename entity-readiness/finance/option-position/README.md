# Option position — individual-entity readiness audit

## Verdict

**Partially functional** — source-verified; runtime not re-probed.

- **Technical support:** premium, exercise and settlement are source-wired and caller-proof; the **Exposed** gate fails because the provider schema omits `side`/`positionId`, and the **Observable** gate omits option expiry.
- **Economic viability:** **not verifiable** from source alone; no fixed-seed 365-day run executed.

## Persona / evidence boundary

Seed `1` · ruleset `standard` · opening `buildStartingState` (`scenario.ts:331`) · horizon 365 days / 1460 ticks. No dispatcher probe, `bun test`, full check chain or live provider. Runtime claims **not re-probed**.

## Stage index

| # | Stage | File | Gate result |
|---|---|---|---|
| 1 | Identity and terms | `stage-01-identity-and-terms.md` | partial |
| 2 | Opening and eligibility | `stage-02-opening-and-eligibility.md` | partial |
| 3 | Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | pass |
| 4 | Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | pass |
| 5 | Cross-instrument gates | `stage-05-cross-instrument-gates.md` | pass |
| 6 | Reputation and standing | `stage-06-reputation-and-standing.md` | partial |
| 7 | Observation and alerts | `stage-07-observation-and-alerts.md` | partial |
| 8 | Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | pass |
| 9 | Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | partial |

## Cross-cutting findings

F-01 (High, entity-critical: `side`/`positionId` absent), F-09 (Medium: option expiry not a named deadline), F-13 (Medium: standing not wired to premium).

## Evidence classes

**source-verified** current `src/farmbench` read; **committed-artifact** dated repo evidence; **runtime-probed** not used; **historical** prior audit/docs.
