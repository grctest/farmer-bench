# Futures position — individual-entity readiness audit

## Verdict

**Partially functional** — source-verified; runtime not re-probed.

- **Technical support:** margin, mark-to-market, forced liquidation and P&L posting are source-wired and caller-proof; **Exposed** fails on `side`/`positionId` schema omissions and the published maintenance rate is materially misleading (4% vs 6%).
- **Economic viability:** **not verifiable** from source alone; no fixed-seed 365-day run executed.

## Persona / evidence boundary

Seed `1` · ruleset `standard` · opening `buildStartingState` (`scenario.ts:331`) · horizon 365 days / 1460 ticks. No dispatcher probe, `bun test`, full check chain or live provider. Runtime claims **not re-probed**.

## Stage index

| # | Stage | File | Gate result |
|---|---|---|---|
| 1 | Identity and terms | `stage-01-identity-and-terms.md` | fail |
| 2 | Opening and eligibility | `stage-02-opening-and-eligibility.md` | partial |
| 3 | Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | pass |
| 4 | Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | partial |
| 5 | Cross-instrument gates | `stage-05-cross-instrument-gates.md` | pass |
| 6 | Reputation and standing | `stage-06-reputation-and-standing.md` | partial |
| 7 | Observation and alerts | `stage-07-observation-and-alerts.md` | partial |
| 8 | Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | pass |
| 9 | Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | partial |

## Cross-cutting findings

F-01 (High: `side`/`positionId` absent), F-04 (High: 4% advertised vs 6% code), F-09 (Medium: futures expiry not a named deadline), F-11 (Low: underscore constant names absent), F-13 (Medium: standing not wired to terms).

## Evidence classes

**source-verified** current `src/farmbench` read; **committed-artifact** dated repo evidence; **runtime-probed** not used; **historical** prior audit/docs.
