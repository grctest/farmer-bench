# Evidence and settlement

**Audit lens:** 03 cell weather farmer  
**Stage verdict:** Gap — full 1 m season not re-probed  
**Evidence:** runtime-probed, committed-artifact, source-verified

## What the design promises

Prompt 3.8 asks whether a probe shows per-cell weather changing grid state and downstream outcomes.

## What I checked against current source

- Runtime probes confirm deterministic deltas, contiguous hail swath and 1 m geometry/addressing (runtime-probed).
- A full 1 m 365-day run was not re-completed; the prior timeout is retained as a committed artifact (committed-artifact).
- No tool exposes the settled quality outcomes (source-verified).

## Verdict

Gap — full 1 m season not re-probed.

## Related findings

F2, F3
