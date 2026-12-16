# Stage 5 - Recurrence and invariants

Goal: `assertApiaryContracts` and fresh offers hold through the tick and year boundary with one contract per year and no double credit.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | invariant hub runs `assertApiaryContracts` on validated ticks |
| Reachable | pass | n/a (validation) |
| Executed | pass | hub called from `assertStateInvariants` |
| Effective | pass | accepted contract must not carry settlement data; a settled one must equal the recomputed fee; two accepted contracts may not overlap a colony in one season | committed-artifact |
| Observable / recoverable | pass | rejected state fails at the phase boundary with a subsystem-specific error | committed-artifact |
| Settled / durable | pass | once-keys prevent double credit across replayed Nights | committed-artifact |

## Trace

- Owner symbol: `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`.
- Ledger: settlement once per contract-year.

## Findings

None.
