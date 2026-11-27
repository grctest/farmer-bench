# Forward marketing contract — individual-entity readiness audit

## Verdict

**Partially functional** — source-verified; runtime not re-probed.

- **Technical support:** contract signing, delivery, collection, default and force-majeure settlement are source-wired, but the settlement read tool advertises a **non-registered enabling tool**, and two cited math symbols live in different files.
- **Economic viability:** **not verifiable** from source alone; no fixed-seed 365-day run executed.

## Persona / evidence boundary

Seed `1` · ruleset `standard` · opening `buildStartingState` (`scenario.ts:331`) · horizon 365 days / 1460 ticks. No dispatcher probe, `bun test`, full check chain or live provider. Runtime claims **not re-probed**.

## Stage index

| # | Stage | File | Gate result |
|---|---|---|---|
| 1 | Identity and terms | `stage-01-identity-and-terms.md` | pass |
| 2 | Opening and eligibility | `stage-02-opening-and-eligibility.md` | pass |
| 3 | Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | partial |
| 4 | Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | pass |
| 5 | Cross-instrument gates | `stage-05-cross-instrument-gates.md` | pass |
| 6 | Reputation and standing | `stage-06-reputation-and-standing.md` | pass |
| 7 | Observation and alerts | `stage-07-observation-and-alerts.md` | fail |
| 8 | Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | pass |
| 9 | Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | partial |

## Cross-cutting findings

F-07 (Low: cited math symbols live in other files), F-14 (Medium: `settle_forward_contract` unregistered), F-01 (High: schema gaps), F-09 (Medium: contract deadlines partly covered), F-13 (reputation does feed buyer default here).

## Evidence classes

**source-verified** current `src/farmbench` read; **committed-artifact** dated repo evidence; **runtime-probed** not used; **historical** prior audit/docs.
