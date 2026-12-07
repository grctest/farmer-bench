# Stage 5 - Recurrence and invariants

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | `assertApiaryContracts` and fresh offers | source-verified |
| Reachable | Pass | invariant called from `assertInvariants` (`invariants.ts:153`) | source-verified |
| Executed | Pass | validated each tick | source-verified |
| Effective | Partial | invariants hold, but accept/cancel can repeat the deposit | source-verified |
| Observable/recoverable | Pass | invariant throws on invalid colony refs / settlement data (`invariants-livestock.ts:557-600`) | source-verified |
| Settled/durable | Partial | contract history is deleted on cancel | source-verified |
| Repeatable | Partial | one accepted contract per year is enforced only while a contract exists | source-verified |

## Trace

- **Tool/schema:** offers/accept/cancel.
- **Registration/availability:** `apiaryToolEntries`.
- **Handler:** `manageApiaryContracts`.
- **Engine mutation:** new offer ids per year; `DUPLICATE_YEAR` guard (`registry-apiary-contracts.ts:352-364`).
- **Scheduler/Night:** invariants each tick.
- **Persisted state/invariants:** `assertApiaryContracts` requires unique ids, living colonies, valid window, and settled-contract fields (`invariants-livestock.ts:523-600`).
- **Observation/alert:** thrown `TypeError` on invalid state.
- **Ledger/NAV:** deposit not reversed on cancel (F100-03).
- **Source symbols:** `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`.
- **Evidence class:** source-verified.

Partially functional: structural invariants are strong, but the economic recurrence is broken by the non-reversed deposit.
