# Stage: landlord standing

Design intent: `lat.md/community-welfare.md#Counterparty reputation` says the named lessor is bound at opening and `landlordReputationKey` resolves it; `lat.md/land-water.md#Leases` says a late installment docks that landlord.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `get_reputation`/`reputationReport` surface counterparty scores. |
| Reachable | Yes | `landlordReputationKey` resolves `landlord-hansen` at opening (`src/farmbench/engine/lease-shared.ts:11`). |
| Executed | Yes | late rent calls `adjustReputation(next, standingKey, -4, ...)` (`src/farmbench/engine/finance/obligations-night.ts:363-382`). |
| Effective | Yes | score is bounded 0..100 (`src/farmbench/engine/reputation.ts:205-253`). |
| Observable/recoverable | Yes | record carries `lastReason`, day, year (`:236-243`); report sorted (`:430-459`). |
| Settled/durable | Yes | persisted in `state.reputation.counterparties`. |
| Repeatable/economical | Yes | application key makes a repeated Night pass idempotent (`src/farmbench/engine/finance/obligations-night.ts:365-367`). |

## Per-stage trace

- **Tool/schema:** reputation is read through the status tools; there is no caller-supplied score argument.
- **Registration/availability:** `COUNTERPARTY` keys pre-seeded by `createReputationState` (`src/farmbench/engine/reputation.ts:483-491`).
- **Handler/engine mutation:** `landlordReputationKey` unifies the abstract `landlord` key with `lease:<id>` and the named catalog lessor (`:173-186`).
- **Scheduler/Night caller:** renewal adjusts standing via `landlordStandingDelta` (`src/farmbench/engine/lease-engine.ts:1424-1430`); late rent docks 4 (`src/farmbench/engine/finance/obligations-night.ts:370-376`); renegotiation moves standing +1 accept / -2 refuse (`src/farmbench/engine/lease-engine.ts:1752-1761`).
- **Persisted state/invariants:** bounded score; regulator violation marks are the only special-case suppression (`src/farmbench/engine/reputation.ts:218-233`).
- **Observation/alert:** standing is not itself an alert; it is a report row.
- **Ledger/NAV:** reputation is explicitly not valued into NAV (`src/farmbench/engine/reputation.ts:6-7`).
- **Source symbol:** `src/farmbench/engine/reputation.ts#landlordReputationKey`, `#adjustReputation`.
- **Evidence class:** source-verified.

## Notes

Standing is named and persistent for the paths that have a caller. A crop-share shortfall does not dock the landlord record (see F-L2), because the shortfall is a tenant/storage failure rather than a landlord underpayment, but the prompt's "record the underpayment" expectation is only partially satisfied: underpayment itself is prevented upstream rather than recorded.
