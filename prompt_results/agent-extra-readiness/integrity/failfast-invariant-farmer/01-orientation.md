# Stage 1 — Orientation

## Contract

Observation tools must surface state and enabling tools before mutation.

## Implementation and live-caller chain

`buildObservation` (`engine/observe.ts:2280-2286`) is invoked from the observation tool; `tools/input-schema-fallbacks.ts` (imported by `tools/registry.ts:12`) closes handler-key drift. `dispatcher.ts` rejects unknown tools/codes via `tool-codes.ts`.

## Evidence

- **source-verified:** caller chain and barrel import.

## Verdict

**Works.** No finding — recorded to distinguish visibility from commit gating.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
