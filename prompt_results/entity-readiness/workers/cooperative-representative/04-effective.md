# Stage 4 - Effective

**Gate:** the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Equity in NAV | coop equity reconciled with ledger (`assertStateInvariants` coop check, `src/farmbench/engine/state/invariants.ts:243`) | source-verified |
| Standing observable | community report includes coop standing | source-verified |
| Durable | coop seam in `FarmState` | source-verified |

## Trace

- Persisted: coop membership/equity
- Symbols: `coopEquityValueCents`
- Class: source-verified

## Assessment

Pass.
