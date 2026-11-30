# Stage 7 — Profit (records farmer)

Stage verdict: **Not verifiable** (source-only). Evidence: **source-verified** mechanics; **committed-artifact** baseline.

## Scope
Reconcile avoided penalties, audit credits, rework, filing fees, cash, liabilities and NAV across complete-record and deliberate-gap seasons; separate recordkeeping support from persona economics.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `get_nav_breakdown`, `get_records_status`, `get_upcoming_obligations` registered. | source-verified |
| Reachable | State derived from filed entries, filings and verification outcomes. | source-verified |
| Executed | Penalties/credits post once via `postLedgerEntry:141`. | source-verified |
| Effective | Coverage feeds scoring at `scoring.ts:939`; clean-audit credit at `verification.ts:851`. | source-verified |
| Observable/recoverable | Status/observation reads disclose finance state. | source-verified |
| Settled/durable | `assertStateInvariants:115`, `assertOperationsLogState:1750`. | source-verified |
| Repeatable/economical | **Not established**: no authorized fixed-seed persona run; baseline belongs to scripted driver. | committed-artifact |

## Complete trace
- **Tool/action/schema:** `get_nav_breakdown`, `get_records_status`, `get_chain_audit`, `get_upcoming_obligations`.
- **Registration/availability:** observability/records/finance registry entries; `TOOL_REGISTRY:579`.
- **Handler:** read handlers; settlement handlers in stages 2–6.
- **Engine mutation:** filing penalties, verification credit, log retention.
- **Scheduler/Night caller:** Night compliance sweeps (`compliance.ts:245,557`), scoring (`scoring.ts:968`).
- **Persisted state/invariants:** `assertStateInvariants:115`, `assertOperationsLogState:1750`.
- **Observation/alert:** `buildObservation:2702`.
- **Ledger/NAV:** `postLedgerEntry:141`; `scoreFarmRun:968`.
- **Exact symbols:** as listed; `docs/reference/scripted-year-baseline.json` (committed-artifact).

## Positive path (proposed, not executed)
Fixed-seed complete-record season: no penalties, clean audit credit, higher NAV than the gap control.

## Negative / guard path (proposed, not executed)
Deliberate-gap season: assert penalties/rework price coverage loss, with M-38-1/M-38-2 distorting the measured gap.

## Findings raised in this stage
E-38-1 (economic not verifiable). Recordkeeping support is source-verified; persona profitability is not claimed.

## Evidence caveat
Source-only at HEAD `b170effb`; runtime **not re-probed**. Persona params as in README.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — E-38-1 remains open in current source. Current relevant symbols: `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`, `src/farmbench/engine/operations-log.ts#withAutoRecordedWorkOrders`, `src/farmbench/engine/commands.ts#executeCommand`. Historical stage analysis above is retained; no runtime probe was run.
