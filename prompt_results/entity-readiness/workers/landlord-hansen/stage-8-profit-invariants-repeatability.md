# Stage 8: Profit, invariants and repeatability

**Verdict: PARTIAL.** Landlord standing is included in NAV and persists, and rent settlement is ledger-backed, but a second-season proof and a 365-day terminal run were not probed.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| NAV includes landlord standing | PASS | `(landlordScore - 50) * 400` (`src/farmbench/engine/scoring.ts:449-454`, constants `:258-260`) | source-verified |
| Rent posts through the ledger | PASS | obligations Night (`src/farmbench/engine/finance/obligations-night.ts:350-389`) | source-verified |
| Standing persists | PASS | stored on `FarmState.reputation` | source-verified |
| Invariants | PASS | community invariant validates the graph (`src/farmbench/engine/state/invariants-community.ts:197-198`) | source-verified |
| Second season | NOT VERIFIED | not run | — |
| 365-day terminal state | NOT VERIFIED | not run | — |
| Viability | NOT ESTABLISHED | rent terms move only outside the opening band within one season (LH-01) | source-verified arithmetic |

## Trace

- Public tools: lease, renegotiation, notice.
- Handler: `scoreFarmRun` (`src/farmbench/engine/scoring.ts:449-454`); obligations Night.
- Engine mutation: rent + standing.
- Scheduler / Night caller: renewal and obligations.
- Persisted state / invariants: reputation, lease, ledger.
- Observation / alert: stage 6.
- Ledger / NAV settlement: one NAV term of 400 cents per point from 50.

## Note

Reproducible arithmetic: landlord at 46 (one late installment) subtracts 1,600 cents from NAV versus neutral; at 51 adds 400 cents.
