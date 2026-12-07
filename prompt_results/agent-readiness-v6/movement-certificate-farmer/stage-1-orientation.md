# Stage 1 - Orientation

Are premises IDs, movement history, certificates, paging cursors and active standstill clocks visible before a move or sale?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `get_observation`, `get_herd_status`, `get_livestock_movements`, `manage_livestock action=standstill_status`, `get_chain_audit` |
| Reachable | Pass | reads |
| Executed | Pass | live engine readers |
| Effective | Pass | state-derived |
| Observable/recoverable | Pass | these are the read paths |
| Settled/durable | n/a | read-only |
| Repeatable | Pass | paginated |

## Trace

- **Tool/schema:** `get_livestock_movements` (`herdId`, `cursor` default 0, `limit` default 50); `manage_livestock action=standstill_status`.
- **Registration/availability:** `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (`get_livestock_movements` at `:1058`); `registry-livestock.ts#manageLivestock`.
- **Handler:** `movementReport` + `movementPage`; `standstillStatus`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** `herd.movements`, `herd.premisesId`, `purchaseOnFile`.
- **Observation/alert:** movement report includes `standstill` and page-local certificate ids.
- **Ledger/NAV:** none.
- **Source symbols:** `src/farmbench/engine/livestock-movements.ts#movementPage` (`:392`), `#movementReport`; `src/farmbench/engine/livestock-reportable.ts#standstillStatus`.
- **Evidence class:** source-verified.

## Assessment

Supported. `get_livestock_movements` returns only the requested page and its page-local certificate ids plus total and next cursor, rather than duplicating full history in every response.
