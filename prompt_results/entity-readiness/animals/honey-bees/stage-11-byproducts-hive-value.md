# Stage 11 — Byproducts and hive value (honey bees, rerun3)

Verified current: splits create a real new colony record; `apiary-gates.ts#allocateColonyId` uses a persisted high-water mark so winter loss cannot reuse ids; `splitGate` prevents splitting an unready colony; no manure stream is fabricated. Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Split creates hive | `bees.ts` split handler; `apiary-gates.ts#allocateColonyId` | source-verified | pass |
| Split gating | `apiary-gates.ts#splitGate` | source-verified | pass |
| No fabricated manure | no bee manure product in catalog/inventory | source-verified | pass |
| Invariants | `state/invariants.ts#assertStateInvariants`, `state/invariants-livestock.ts#assertApiaryContracts` | source-verified | pass (HB-02 citation) |

## Full trace

- **Tool/action:** `manage_bees action:split`.
- **Handler:** checks splitGate, allocates monotonic B-NNN id, stamps daughter colony population/health/mites.
- **Night:** colony records survive tick; invariants reject duplicate ids/negative counts.

## Findings / now-fixed

- HB-02 (Low): `assertApiaryContracts` owner citation drift.
- Now-fixed: high-water id allocation prevents duplicate-id invariant failures after winter loss.
