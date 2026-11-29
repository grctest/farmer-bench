# Stage 11 — Profit, invariants and repeatability

**Stage verdict:** Not verifiable
**Findings:** F-07
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Invariants | `infrastructure-assets.ts#assertInfrastructureState / invariants.ts#assertStateInvariants` | source-verified |
| Persistence | `extendedSystems.infrastructure.assets` | source-verified |

## Complete trace

- **Exposed:** n/a
- **Reachable:** n/a
- **Executed:** n/a
- **Effective:** condition/due/failure history persist across ticks and year boundary
- **Observable:** status discloses state
- **Settled:** one ledger posting per repair
- **Repeatable:** source proves persistence across a tick; a full season run was not probed

## Fix / next step

Run an authorized fixed-seed 365-day probe before claiming profitability or terminal-state reachability.
