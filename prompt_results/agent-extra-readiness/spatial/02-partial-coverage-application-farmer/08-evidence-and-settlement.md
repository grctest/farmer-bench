# Evidence and settlement

**Audit lens:** 02 partial coverage application farmer  
**Stage verdict:** Gap — no tool-driven local evidence  
**Evidence:** runtime-probed, source-verified

## What the design promises

Prompt 3.8 requires seeded evidence that the partial-coverage guarantee holds.

## What I checked against current source

- Runtime probe: `bun run farmbench run --seed 1` → 1460 steps, NAV 12,083,605, hash `26d5020f…`; noop driver applies nothing (runtime-probed).
- Focused probes confirm the rate cap but no tool-driven half-field burn reaches settled grid quality (runtime-probed/source-verified).

## Verdict

Gap — no tool-driven local evidence.

## Related findings

F1, F2, F4
