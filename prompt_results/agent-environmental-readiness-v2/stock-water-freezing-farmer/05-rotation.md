# Stage 5 - Rotation

## What works (source-verified)

- `src/farmbench/engine/grazing.ts#checkRotation(paddock, {tMinC})` delegates to `rotationGate` with rest days, fence state, `waterHeated` and `tMinC`, and returns a typed grazing error when a paddock is not ready.
- `paddockWaterShare({tMinC, waterHeated})` prices the usable water share on the paddock.
- Housing tool calls derive `tMinC` from state (`paddockTMinC(state, context)`) and echo a caller value as ignored - caller `tMinC` is not trusted.
- Grazing consumes water reserve and refuses a frozen paddock through the gate.

## Gaps for an agent

- **`paddockTMinC` falls back to 10 C when no context seed exists** (`housing.ts` line 83). In any direct/scripted invocation without a run context the rotation gate sees a balmy day and frozen water is never detected (High - the prompt's caveat).
- The gate is binary (open/blocked); a paddock with 25% drinkable water is treated the same as one with 75% for rotation purposes (Low).

## Fix

Make the seed required (throw or mark `weatherSource: 'unavailable'`) and pass the actual regime-aware tMin; let the rotation gate use the water share threshold rather than a binary heater flag.
