# Stage 2 - Filing

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `file_log_entry` registered |
| Reachable | Pass - M/A/E |
| Executed | Pass (source) - entry appended with actor/action/target/note |
| Effective | Pass (source) - entry counts as evidence |
| Observable/recoverable | Pass - validation codes |
| Settled/durable | Pass (source) - bounded retention |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Filing appends a dated, bounded entry | `src/farmbench/engine/operations-log.ts#fileOperationsLog` | SV |
| Retention is 120 entries | `#MAX_OPERATIONS_LOG_ENTRIES` | SV |
| State is validated | `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState` | SV |
| Agent entries are distinguishable from command entries | `src/farmbench/engine/commands.ts#executeCommand` (`filedByAgent: false`) | SV |

## Trace

- Tool: `file_log_entry`.
- Availability: M/A/E.
- Handler mutation: appends entry.
- Night: none.
- Persisted state: operationsLog seam.
- Observation: coverage/due.
- Ledger/NAV: none.
- Rejection/recovery: invalid action/target rejected.

## Notes

Oldest rows are dropped rather than archived, so this is recent evidence only.
