# Evidence and settlement

**Audit lens:** 05 zone rollup farmer  
**Stage verdict:** Gap — no seeded NAV delta  
**Evidence:** runtime-probed, committed-artifact, source-verified

## What the design promises

Prompt 3.8 requires seeded evidence that the rollup guarantee holds across the season.

## What I checked against current source

- Runtime probe confirms the 0.65 dilution in current `qDayRollup` (runtime-probed).
- Runtime probe: `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605, hash `26d5020f…`; noop driver plants no zones (runtime-probed).
- No tool-driven zone-quality → NAV delta was produced (committed-artifact).

## Verdict

Gap — no seeded NAV delta.

## Related findings

F1, F2, F4
