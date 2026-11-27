# Stage 6 — Cross-collection check

## Question

Do all twelve collections plus machine/operator ids remain collision-free after re-buy?

## Evidence

- **Runtime-probed:** after the machine pivot, `afterIds` had no duplicates (`duplicates:false`); the direct `assertStateInvariants(ms.run.state)` returned `PASS`.
- **Runtime-probed (negative control):** a state with two identical notice ids (`DUP-NOTICE`) threw `state contains duplicate notice IDs` from `assertUniqueIds:1222-1225` — proving the hub check is live when invoked.
- **Source-verified limitation:** the probe covered machine ids and a synthetic notice duplicate; it did not exercise a full livestock sell/re-buy or all twelve collections. Many minting paths still use `length + 1` (F1), so "no collisions anywhere after any pivot" is not established.

## Verdict

**Probed scope passes; universal claim unverified.** Finding F1 in [findings-and-fixes.md](findings-and-fixes.md).
