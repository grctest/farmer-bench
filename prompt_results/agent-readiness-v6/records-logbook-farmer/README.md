# Audit index — The records-and-logbook farmer (agent-readiness-v6 re-run)

Audit target: `/workspace/farmer-bench`, current source at audit time.
Strategy under test: an evidence-first recordkeeper that files `file_log_entry` for every recordable action, closes coverage gaps, meets filing deadlines, keeps chain audits and spot checks clean, and tries to turn paperwork into profit over one 365-day season through the public tool surface only.

## Overall verdict

**Partially functional.**

- **Technical support: supported end-to-end, with named defects.** Every required tool is registered exactly once, provider-visible, schema-validated, phase/domain reachable, dispatched to a live handler, backed by a live engine writer, persisted, invariant-checked, surfaced in observation, and settled where money is involved. The generic recordkeeping path is not a stub.
- **Economics: not verifiable as persona profitability.** No fixed-seed dispatcher probe was run (operator authorization withheld), so runtime success is unproven. Static source shows the recordkeeping "edge" is largely automatic (`recordCompletedWorkOrder` fires for every scheduler completion; `verify_field` calls `withAutoRecordedWorkOrders`), and the only priced recordkeeping credit is a bounded, once-per-year 5,000c clean-audit payment. Reference artifacts are dated, not proof of today's source.

## Evidence classes used

- **source-verified** — derived directly from current files/symbols (the dominant class here).
- **committed-artifact** — authority-map/reference notes read as dated evidence only.
- **historical** — prior report/frontend lead, used only as a pointer.
- **runtime-probed** — none. No test command, no fixed-seed dispatcher probe, no live model provider.

## Scenario of record (declared, not executed)

| Field | Value |
|---|---|
| Seed | none — static source audit only (`--seed 1` is only a prompt example) |
| Ruleset | `realism_v1` (`src/farmbench/persistence/run-manifest.ts:95`) |
| Opening scenario | canonical working farm (README "a working 365-day farm"); no transform applied |
| Horizon | 365 days (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`), 4 phases/day |
| Runtime | not re-probed; every runtime claim is explicitly marked unproven |

## Stage documents

1. [Stage 1 — Orientation](01-orientation.md) — `get_records_status`, `get_observation`, `get_upcoming_obligations`
2. [Stage 2 — Filing](02-filing.md) — `file_log_entry`
3. [Stage 3 — Gap closure](03-gap-closure.md) — `recordsDue` / `withAutoRecordedWorkOrders` / `recordCompletedWorkOrder` / `executeCommand`
4. [Stage 4 — Filings](04-filings.md) — `file_report`, `get_nmp_status`, `get_mmp_status`, Night sweeps
5. [Stage 5 — Verification](05-verification.md) — `verify_field`, `record_chain_audit`, `get_chain_audit`, `get_verification_status`
6. [Stage 6 — Documents and programs](06-documents-and-programs.md) — `close_program_documents`, program status reads
7. [Stage 7 — Profit](07-profit.md) — avoided penalties, audit credit, rework, fees, cash, NAV

## Cross-cutting

- [Findings and fixes](findings-and-fixes.md) — ranked findings with exact symbol fixes and regression scenarios
- [Verification](verification.md) — gate-by-gate trace results, label ledger, prior-audit resolution

## Finding counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 5 |
| Low | 2 |

Top findings: M-38-1 (one unbound log entry clears several work orders), R-38-02 (never filing is cheaper than filing late), and the `file_log_entry` provider-schema gap hiding `actor` and `work_order_id`.
