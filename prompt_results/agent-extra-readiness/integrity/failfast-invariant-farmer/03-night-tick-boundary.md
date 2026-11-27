# Stage 3 — Night tick boundary

## Question

Does the multi-phase Night settlement drive a hub check after its batched mutations?

## Intended contract

`lat.md/engine-support.md` and `lat.md/invariants.md#Invariant hub:9-16`: the tick/commit plumbing checks state after batched system mutations.

## Evidence

- **Source-verified:** `src/farmbench/engine/tick.ts#runSystems:90-104` runs `CANONICAL_SYSTEM_ORDER` (`:26-44`) then `assertStateInvariants(current)` at `:103` when `options.validate ?? true`. `src/farmbench/engine/effects.ts#applyEffects:104-115` validates after every effect batch (`:115`). `src/farmbench/engine/scheduler/index.ts:1268` validates after work-order progression.
- **Runtime-probed:** the invalid cash/ledger state from Stage 2 was rejected with `ledger cash must equal the finance cash balance` when `end_phase` drove the Night tick — proving the Night boundary gate is live.

## Verdict

**Works** when validation is enabled (see F3 for the conditional `endPhase` path). No separate finding at this stage.
