# Stage 1 - Opening

Goal: `competitorOpeningEconomics` and `competitorBookedUnits` seed every competitor once from catalog and shared seed.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | competitor rows are read through observation and the arena tool | committed-artifact |
| Reachable | pass | arena created at run open when the catalog has competitors | committed-artifact |
| Executed | pass | `competitorOpeningEconomics` writes opening NAV with +/-2% jitter, standing 50+/-5, cash 12%/22% of NAV by behaviour | committed-artifact |
| Effective | pass | `competitorJitter` derives from a canonical hash, so the same seed yields the same rival | committed-artifact |
| Observable / recoverable | pass | `publicCompetitorRows` returns copied rows | committed-artifact |
| Settled / durable | pass | arena state persisted on `state.competitors` | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/competitor-arena.ts#competitorOpeningEconomics`, `#competitorBookedUnits`, `#competitorJitter`, `#publicCompetitorRows`.

## Findings

None.
