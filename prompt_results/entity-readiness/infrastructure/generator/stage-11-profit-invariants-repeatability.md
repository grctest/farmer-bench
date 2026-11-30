# Stage 11 — Profit, invariants and repeatability

**Stage verdict:** Not verifiable
**Findings:** F-07
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Invariants | `infrastructure-assets.ts#assertInfrastructureState` | source-verified |

## Complete trace

- **Exposed:** n/a
- **Reachable:** n/a
- **Executed:** n/a
- **Effective:** state persists
- **Observable:** status
- **Settled:** one posting
- **Repeatable:** no runtime season

## Fix / next step

Run an authorized fixed-seed probe before claiming profitability.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — mechanics hold, no fixed-seed entity margin exists**. Current authority/authorities: `scoring.ts#computeNav`, `capped service factors`, `no fixed-seed entity margin`. No dispatcher probe, live provider, `bun test` or full suite was run.
