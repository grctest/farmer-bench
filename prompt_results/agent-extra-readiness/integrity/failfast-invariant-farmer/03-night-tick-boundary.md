# Stage 3 — Night tick boundary

## Contract

Night settlement must run a hub check after batched mutations.

## Implementation and live-caller chain

`tick.ts#runTick` calls `assertStateInvariants(current)` at `:103` (default `validate`), and `facade.ts#endPhase` calls it at `:307` inside `if (validate)` (`:303-309`). `effects.ts:115`, `scheduler/index.ts:1268` also gate their paths.

## Evidence

- **source-verified:** all four hub call sites plus `facade.ts:303-309`.

## Verdict

**Partial — [F2](findings-and-fixes.md):** the Night path is covered, but `endPhase` validation is conditional for non-Night phases.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
