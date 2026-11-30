# Stage 11 — Resale and NAV

**Stage verdict:** Partial
**Findings:** F-C1, F-C6
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| NAV | `scoring.ts#collectRawSums / scoring-nav-helpers.ts` | source-verified |
| Resale basis | `infrastructure-assets.ts#FLOWER_COOLER_BUILD_SPEC.fullResaleValueCents` | source-verified |

## Complete trace

- **Exposed:** detailed NAV
- **Reachable:** only if structure exists
- **Executed:** structure value enters NAV
- **Effective:** resale basis set on builder
- **Observable:** NAV bucket
- **Settled:** no double count
- **Repeatable:** no reachable cooler

## Fix / next step

Expose the builder so the value path can fire.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `scoring.ts#computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.
