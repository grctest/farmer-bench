# Operating line — individual-entity readiness audit

## Verdict

**Partially functional** — source-verified; runtime not re-probed.

- **Technical support:** the core loop is source-wired (registry → handler → ledger → Night → observation), but the **Exposed** and **Observable** gates fail for provider-visible schemas and deadline disclosure.
- **Economic viability:** **not verifiable** from a source-only audit; no fixed-seed 365-day run was executed, and generic reference profitability is not entity-specific.

## Persona / evidence boundary

Seed `1` · ruleset `standard` · opening scenario `buildStartingState` (`src/farmbench/engine/scenario.ts:331`) · horizon 365 days / 1460 ticks. No dispatcher probe, no `bun test`, no full check chain, no live provider (no operator authorization). Every runtime claim is labelled **not re-probed**.

## Stage index

| # | Stage | File | Gate result |
|---|---|---|---|
| 1 | Identity and terms | `stage-01-identity-and-terms.md` | partial |
| 2 | Opening and eligibility | `stage-02-opening-and-eligibility.md` | pass |
| 3 | Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | pass |
| 4 | Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | partial |
| 5 | Cross-instrument gates | `stage-05-cross-instrument-gates.md` | pass |
| 6 | Reputation and standing | `stage-06-reputation-and-standing.md` | partial |
| 7 | Observation and alerts | `stage-07-observation-and-alerts.md` | partial |
| 8 | Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | pass |
| 9 | Profit, invariants, repeatability | `stage-09-profit-invariants-and-repeatability.md` | partial |

## Cross-cutting findings (see `findings-and-fixes.md`)

- F-01 (High) generated provider schemas omit handler arguments.
- F-03 (Medium) `get_credit_status` does not disclose prime/rate/collateral/next-due.
- F-05 (Medium) cited `requestEmergencyMicro` symbol is absent; real writer is the `request_emergency_micro` tool.
- F-09 (Medium) `namedDeadlines` omits loan/covenant deadlines.
- F-13 (Medium) reputation multipliers do not feed lender credit terms.

## Evidence classes

**source-verified** = read from current `src/farmbench` with exact symbol. **committed-artifact** = dated repo artifact, not proof of today's behavior. **runtime-probed** = not used in this audit. **historical** = prior audit/docs, not current status.
