# Stage 4: Canonical order

Is `CANONICAL_SYSTEM_ORDER` the order systems are really invoked each tick?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Exported and re-exported by `public/engine.ts` |
| Reachable | Yes | `SYSTEM_INDEX`, `validateSystemOrder`, `standardSystemNames` |
| Executed | Yes | `validateSystemOrder` runs on every `runTick` |
| Effective | Yes | Out-of-order or duplicate systems throw before any run |
| Observable | Yes | `systems` names reported in observation |
| Settled | Yes | Not applicable (ordering guarantee) |
| Repeatable | Yes | Frozen tuple |

## Trace

- Constant: sixteen slots `clock … observation` (`src/farmbench/engine/tick.ts:33-50`).
- Enforcement: `SYSTEM_INDEX` built from it (`tick.ts:68-70`); `validateSystemOrder` rejects
  unknown, duplicate, or out-of-order systems (`tick.ts:144-163`), called at `tick.ts:97`
  before the loop.
- Iteration: `runTick` iterates the caller-assembled `systems` array (`tick.ts:106-108`), and
  `assertSameSystemSet` (when `expected` supplied) compares names to
  `standardSystemNames` (`tick.ts:94-96`; `src/farmbench/engine/systems.ts:142-160`).
- Assembly order: `createStandardSystems` pushes systems in the same order
  (`systems.ts:163-230`).
- Source symbol: `CANONICAL_SYSTEM_ORDER` (`tick.ts:33`), `runTick` (`tick.ts:87`).
- Evidence class: source-verified.

## Verdict

Functional. Nuance: the constant is the validation/expected-set authority, not the literal
array being iterated; iteration is over the assembled systems, which the order check and exact
set assertion pin to the canonical order. No finding.
