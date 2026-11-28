# Stage 8 — Evidence and settlement

## Contract

A fixed-seed year must produce evidence that the hub gates mutations.

## Implementation and live-caller chain

Runtime probe at seed 1 shows the gate firing at a tool boundary; `tick.ts:103`, `facade.ts:307` and `snapshot-storage.ts:344` cover tick/phase/read boundaries. The envelope helpers remain unused.

## Evidence

- **runtime-probed + source-verified:** see [F1/F2](findings-and-fixes.md) for the remaining seams.

## Verdict

**Partial.** Hub enforcement is live; canonical envelope documentation and conditional `endPhase` validation remain.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.
