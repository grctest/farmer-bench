# Gate 6 — Observable and actionable

Verdict: **Partially verified**.

| Alert / readout | Code | Enabling tool | Evidence |
|---|---|---|---|
| Bulk tank observation | `bulkTankObservation` | cooling repair (`engine/dairy-operations.ts`) | source-verified (symbol) |
| Tank dump | `tankDumpNotice` | sell/dump (`dairy-operations.ts`) | source-verified (symbol) |
| Herd health alerts | `herdHealthAlerts` | vet work (`engine/herd-health-programme.ts`) | source-verified (symbol) |
| Herd work alerts | `herdWorkAlerts` | herd work (`engine/herd-work.ts`) | source-verified (symbol) |
| Machinery status/upkeep | `get_machinery_status`/`get_upkeep` | service/repair | source-verified (tools) |

Enabling-tool resolution for every dairy alert was not exhaustively checked.
