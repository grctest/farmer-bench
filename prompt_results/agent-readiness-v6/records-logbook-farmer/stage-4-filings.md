# Stage 4 — Filings (records farmer)

Stage verdict: **Fully functional by source.** Evidence: **source-verified**.

## Scope
`file_report`, `get_nmp_status`, `get_mmp_status`, `get_upcoming_obligations`: requirement discovery, current-clock filing, lateness penalties, annual revisions, MMP deadline sweeps, once-only Night charges.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `file_report` at `compliance.ts:450`; status reads registered once. | source-verified |
| Reachable | Filing uses the persisted clock and published requirements. | source-verified |
| Executed | `evaluateComplianceFiling:181` called by `sweepComplianceFilings:245`. | source-verified |
| Effective | Late penalties and annual revision logic computed from persisted filings; audit at `:407`. | source-verified |
| Observable/recoverable | `get_upcoming_obligations` and alerts disclose deadlines; enabling tools in rejection data. | source-verified |
| Settled/durable | Once-only Night charges via `postLedgerEntry:141`; MMP sweep at `:557`. | source-verified |
| Repeatable/economical | Duplicate-year behavior derives from persisted filings; no runtime probe. | source-verified (not runtime-probed) |

## Complete trace
- **Tool/action/schema:** `file_report`, `get_nmp_status`, `get_mmp_status`, `get_upcoming_obligations`.
- **Registration/availability:** `compliance.ts:450`; `TOOL_REGISTRY:579`, `availableToolsForState:715`.
- **Handler:** compliance tool handlers.
- **Engine mutation:** `compliance-system.ts#evaluateComplianceFiling:181`; `compliance.ts#sweepComplianceFilings:245`, `#auditComplianceFilings:407`, `#sweepMmpDeadlines:557`.
- **Scheduler/Night caller:** Night sweeps run each season tick; no duplicate charge marker without a caller is claimed.
- **Persisted state/invariants:** filings and penalty markers; `assertStateInvariants:115`.
- **Observation/alert:** obligation entries (`finance.ts:203-207`), `buildObservation:2702`.
- **Ledger/NAV:** `postLedgerEntry:141`; penalties/fees post through the filing path.
- **Exact symbols:** `src/farmbench/tools/registry/compliance.ts:450`; `src/farmbench/engine/compliance-system.ts:181`; `src/farmbench/engine/compliance.ts:245,407,557`.

## Positive path
File each required report before its deadline; assert no penalty and clean audit.

## Negative / guard path
Miss an MMP deadline; assert a priced penalty and an enabling tool for the next filing opportunity.

## Findings raised in this stage
None.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/engine/commands.ts#executeCommand`. Historical stage analysis above is retained; no runtime probe was run.
