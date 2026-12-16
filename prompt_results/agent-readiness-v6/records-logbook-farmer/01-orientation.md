# Stage 1 - Orientation

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `get_records_status`, `get_observation`, `get_upcoming_obligations` registered |
| Reachable | Pass - phase `*` |
| Executed | Pass (source) - reads project the log and obligations |
| Effective | Pass (source) |
| Observable/recoverable | Pass - due entries name actions |
| Settled/durable | n/a |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Records status is a registered read | `src/farmbench/tools/registry/records.ts#recordsToolEntries` | SV |
| Coverage is a bounded share of recordable work | `src/farmbench/engine/operations-log.ts#operationsLogCoverage` | SV |
| Due alerts are emitted to observation | `#operationsLogAlerts`; `src/farmbench/engine/observe.ts#buildObservation` | SV |
| Payable wall is shared with the observation | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` | SV |

## Trace

- Tools: read-only.
- Availability: none.
- Mutation: none.
- Night: due notices.
- Persisted state: operations log, scheduled items.
- Observation: records status.
- Ledger/NAV: none.
- Rejection: unknown ids.

## Notes

The status read is the only view of the retained log window.
