# Stage 08 — Profit, invariants and repeatability

**Stage verdict:** Not verifiable
**Findings:** F-I5
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Invariants | `state/invariants.ts#assertStateInvariants` | source-verified |

## Complete trace

- **Exposed:** n/a
- **Reachable:** n/a
- **Executed:** n/a
- **Effective:** state survives tick
- **Observable:** n/a
- **Settled:** purchase/application post once
- **Repeatable:** no runtime season

## Fix / next step

Run an authorized fixed-seed 365-day probe and report marginal contribution.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-operations.ts`, `fertilizer.ts`, `ledger.ts`. Open finding(s) carried here: `F-I5`. No runtime provider or full suite was run.
