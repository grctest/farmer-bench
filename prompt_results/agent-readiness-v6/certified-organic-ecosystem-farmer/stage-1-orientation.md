# Stage 1 - Orientation

Goal: transition days, unreachable-this-run flags, record gaps, credit status, stacking conflicts, deadlines and enabling tools.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_certifications`, `get_records_status`, `get_ecosystem_markets`, `get_upcoming_obligations`, `get_observation`, `get_profit_levers` | committed-artifact |
| Reachable | pass | reads are phase `'*'` or program-domain reads | committed-artifact |
| Executed | pass | `certificationStatus` is clock-derived; `certificationUnreachableThisRun` explains a horizon miss | source-verified (`src/farmbench/engine/certifications.ts:187`) |
| Effective | pass | credit status and stacking conflicts derive from persisted records | committed-artifact |
| Observable / recoverable | pass | obligations wall includes certification/lease/compliance deadlines on a 60-day horizon | committed-artifact |
| Settled / durable | n/a | read-only | - |

## Trace

- Tools: the six reads above.
- Owner symbols: `src/farmbench/engine/certifications.ts#certificationStatus`, `#certificationUnreachableThisRun`; `src/farmbench/engine/observe-alerts.ts#namedDeadlines`.

## Findings

None.
