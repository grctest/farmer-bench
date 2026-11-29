# Stage 9 — NAV, write-down and scoring

**Stage verdict:** Functional + asymmetry
**Findings:** F-06, F-07
**Evidence class:** source-verified (direct reads of current `src/`); no runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence |
|---|---|---|
| Aggregator | `scoring.ts#collectRawSums` | source-verified |
| Helper uncalled | `infrastructure-service.ts#infrastructureAssetNavCents` | source-verified |

## Complete trace

- **Exposed:** detailed NAV bucket
- **Reachable:** condition-derived
- **Executed:** single write-down
- **Effective:** failed generator reduces NAV
- **Observable:** detailed NAV
- **Settled:** once
- **Repeatable:** duplicate rejected

## Fix / next step

Align helper and opening condition.
