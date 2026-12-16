# Stage 6 — Hub assertion

Question: confirm `assertStateInvariants` checks every quantity and money field on each commit.

## What works

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 115) calls `assertNonNegative(state)` (line 122), which enumerates cash, debt, loan balances, inventory `valueCents` and `quantity`, machine values, structure values, field acres, scheduled amounts, work-order acres and more, requiring safe integers (with a fractional exemption only for work-order acres) and non-negative values except cash (source-verified, lines 1434–1562).
- It runs at every tool commit, Night close, run creation/restore and persisted read (see the fail-fast audit).

## What is broken or missing

- Inventory `quantity` is required to be a safe integer for **every unit**, including mass units the engine stores fractionally (F1). Either the hub is too strict or the mass writers are wrong; today the combination is inconsistent.

## Evidence

- Source-verified: `invariants.ts` lines 1434–1485, 1540–1562.
