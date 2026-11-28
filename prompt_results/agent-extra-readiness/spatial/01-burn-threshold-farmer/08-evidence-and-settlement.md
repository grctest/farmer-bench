# Evidence and settlement

**Audit lens:** 01 burn threshold farmer  
**Stage verdict:** Gap — mechanic not observable in seeded year  
**Evidence:** runtime-probed, source-verified

## What the design promises

Prompt 3.8 requires seeded evidence that the per-cell burn guarantee holds.

## What I checked against current source

- Runtime probe: `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605, hash `26d5020f…`; noop driver performs no applications (runtime-probed).
- Focused probes confirm threshold parity and the 0.65 dilution, but no tool-driven burn reaches settlement (source-verified/runtime-probed).

## Verdict

Gap — mechanic not observable in seeded year.

## Related findings

F1, F2, F3
