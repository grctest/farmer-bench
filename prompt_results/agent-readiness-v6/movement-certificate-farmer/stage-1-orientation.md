# Stage 1 — Orientation (partially functional)

Movement history, certificates, standstill state and chain audit are readable through public tools and survive observation truncation.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_observation` (`tools/registry/observe.ts:301`), `get_herd_status` (`foundation.ts:112`), `get_livestock_movements`, `manage_livestock action=standstill_status`, `get_chain_audit` (`foundation.ts:858`) |
| Reachable | Pass | source-verified | read-only/all-phase entries |
| Executed | Pass | source-verified | `movementPage` (`livestock-movements.ts:352`), `standstillStatus` (`livestock-reportable.ts`) |
| Effective | Pass | source-verified | `certificateForHerd` (`livestock-movements.ts:383`), `orderStandstill` (`livestock-reportable.ts`) |
| Observable | Pass | source-verified | `observe-views.ts`/`observe-alerts.ts` project state; movement paging cursor supported |
| Settled/durable | Pass | source-verified | `HERD_MOVEMENT_PAGE=50` paging, cap 256 (`livestock-movements.ts:25`) |
| Repeatable | Pass | source-verified | ordinal arithmetic |

## Trace

`get_livestock_movements` pages the herd's movement ledger via `movementPage` with a 50-row page. `get_chain_audit` returns `chainAuditReport(state)` (`foundation.ts:858`). `standstill_status` exposes active orders from `livestock-reportable.ts`.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Chain audit publicly readable | source-verified | `foundation.ts:858` |
| Movement paging installed | source-verified | `livestock-movements.ts:352,432` |

No finding at this stage. No runtime probe.
