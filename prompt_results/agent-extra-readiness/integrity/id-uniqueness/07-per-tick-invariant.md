# Stage 7 - Per-tick invariant

Call `assertStateInvariants` at each validated tick and record any duplicate-id failure.

## What works

- The hub calls `assertUniqueIds` on every invocation (`invariants.ts:126`), so a duplicate in a checked list fails fast on every validated tick, tool commit and persisted read. The dispatcher turns the throw into a rejected tool envelope without committing (`dispatcher.ts:1540-1554`).
- The work-order high-water check (`invariants.ts:1310-1316`) is a genuine anti-recycling guard, and the apiary high-water check (`invariants-livestock.ts:437-447`) fails closed when a persisted colony id is ahead of the mark.
- `assertUnique` (`invariants.ts:1412-1416`) is a simple, correct Set-based check.

## What is missing

- A recycled id does not create a duplicate **within** a list, so the hub cannot see it: after sell+re-buy, `state.machinery.machines` has one `M-00N`, and the stale reference lives in a different list that is not cross-checked (`I-01`, `I-02`, `I-04`).
- Collections outside the sweep would not fail even on a true duplicate (`I-04`).
- `I-03` collisions are caught (and thus turn a legal action into a `VALIDATION_ERROR`), but no test asserts the message names the colliding collection as a usability fix.

## Verdict

Functional for the lists it covers; blind to recycling and to uncovered namespaces.
