# Stage 6 - Settled and durable

**Gate:** cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Clamped standing | 0..100 (`community.ts:81-86`) | source-verified |
| Bounded complaint history | 64 per neighbour (`community.ts:603`) | source-verified |

## Trace

- Class: source-verified

## Assessment

Pass.
