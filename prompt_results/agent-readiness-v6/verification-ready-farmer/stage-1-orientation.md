# Stage 1 — Orientation

Reads that must disclose duty windows, missing rows, completed work lacking records, critical unreviewed tasks and enabling tools, with deadlines visible before Night.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_lifecycle_duties` (`src/farmbench/tools/registry/w3-read-tools.ts:602`), `get_chain_audit` (`src/farmbench/tools/registry/foundation.ts:168`), `get_records_status` (`src/farmbench/tools/registry/records.ts:57`), `get_task_queue` (`src/farmbench/tools/registry/delegation.ts:136`), `get_observation` |
| Reachable | Pass | read-only; `get_records_status` phase `*` (`records.ts:60`) |
| Executed | Pass | `chainAuditReport` derives rows from state (`src/farmbench/engine/chain-audit.ts:41`) |
| Effective | Pass | report is the same structure consumed by `verificationFieldsFor` |
| Observable | Pass | missing rows counted; `traceable` flag exposed |
| Settled | n/a | read-only |
| Repeatable | Pass | deterministic |

## Per-stage trace

- **Tool / schema:** the five reads above.
- **Registration / availability:** w3, foundation, records and delegation registries; no hidden state.
- **Handler:** `chainAuditReport`, `verificationFieldsFor`, `recordsDue`, `operationsLogCoverage`.
- **Engine mutation:** none.
- **Scheduler / Night caller:** none (reads).
- **Persisted state / invariants:** reads `state.chainAudit`, `extendedSystems.verification`, `extendedSystems.operationsLog`.
- **Observation / alert:** `get_observation` alerts name enabling tools (`src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`).
- **Ledger / NAV:** none.
- **Source symbols:** `[[src/farmbench/engine/chain-audit.ts#chainAuditReport]]`, `[[src/farmbench/engine/verification.ts#verificationFieldsFor]]`.
- **Evidence class:** source-verified.

**Stage verdict: Fully functional.**
