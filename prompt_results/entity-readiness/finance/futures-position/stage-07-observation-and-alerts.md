# Stage 07 — Observation and alerts

Verify read tools disclose position, terms, next deadline, collateral status and enabling tool. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Read tool | quotes.ts:589-636 publishes marks, P&L, margins, expiry, `enablingTool:'close_position'` | source-verified | partial |
| Deadline wall | finance.ts:215-218 `futures_expiry:<id>` only for same-year expiry | source-verified | FUT-02 |
| Maintenance readout | quotes.ts:622-624 uses base rate only | source-verified | FUT-01 |

## End-to-end trace

- **Exposed**: read-only tools
- **Reachable**: phase '*'
- **Executed**: state reads
- **Effective**: agent can locate positions
- **Observable**: two gaps: floor and next-year expiry
- **Settled / durable**: n/a
- **Repeatable**: stable

## Verdict

Partially functional. Finding: FUT-01, FUT-02 (open).
