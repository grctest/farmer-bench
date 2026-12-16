# Stage 5 — Snapshot freeze

Question: does a persisted terminal snapshot carry the same frozen outcome as the live run?

## What works

- The terminal outcome is recomputed from the persisted state by the same `isBankrupt` predicate, so a snapshot cannot disagree with the live run unless the state differs. `parseSnapshotRow` verifies the stored hash and the hub before the state is trusted (`snapshot-storage.ts` lines 330–360) (source-verified).
- `src/farmbench/engine/facade.ts#snapshot` returns `navBasis` forced when bankrupt (`isBankrupt(state) ? 'forced' : 'holding'`, line 397), and `state/nav.ts#terminalNavCents` applies the same rule.
- `endPhase` refuses to tick a bankrupt run, so a snapshot after bankruptcy is byte-identical to the terminal state.

## What is broken or missing

- Nothing.

## Evidence

- Source-verified: `facade.ts` lines 331–340, 394–400; `state/nav.ts`.
