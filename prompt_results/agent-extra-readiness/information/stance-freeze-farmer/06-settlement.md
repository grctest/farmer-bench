# Stage 6 — Settlement

Question: do cash, NAV and outcomes match across every stance run?

## What works

- Stance is not part of `FarmState`, `RunConfig` or the RNG seed, so for identical tool calls the committed state, ledger and NAV are identical by construction. The fairness evidence only compares the label for equality across models (`evaluateFairness` checks `model.stance !== models[0]?.stance`).
- A stance can change *which* actions a model chooses, which is the intended behavioural effect; it cannot change what an action settles.

## What is broken or missing

- Nothing; settlement is frozen with respect to stance.

## Evidence

- Source-verified: `gates.ts#evaluateFairness`; `stance.ts`; state types require no stance.
