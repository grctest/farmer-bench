# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Are premises ids, movement history, certificates, paging cursors and standstill clocks visible before a move or sale?

## Trace

| Element | Value |
|---|---|
| Public tools | `get_observation`, `get_herd_status` (`foundation.ts:282`), `get_livestock_movements`, `manage_livestock action=standstill_status`, `get_chain_audit` |
| Registration | foundation and livestock groups |
| Handler | movement read pages through `src/farmbench/engine/livestock-movements.ts#movementPage` (412); standstill via `src/farmbench/engine/livestock-reportable.ts#standstillStatus`; chain audit via `chainAuditReport` |
| Persisted state | `herd.movements` (≤256 by invariant), certificates, reportable orders |
| Observation | movement summary, standstill clocks, certificate ids per page
| Ledger/NAV | read-only |
| Invariant | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` (movements bounded)
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled n/a; Repeatable pass.
