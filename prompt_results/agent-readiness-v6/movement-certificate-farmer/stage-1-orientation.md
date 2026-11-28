# Stage 1 — Orientation (Fully functional)

`get_observation`, `get_herd_status`, `get_livestock_movements`, `manage_livestock action=standstill_status` and `get_chain_audit` expose premises IDs, movement history, certificates, paging cursors and standstill clocks.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_livestock_movements`, `get_chain_audit` (`foundation.ts:144`), `standstill_status` (`registry-livestock-followups.ts:1373`) |
| Observable | Pass | source-verified | `movementPage` (`livestock-movements.ts`), `standstillStatus` (`livestock-reportable.ts`), chain audit report |

## Trace

`get_herd_status` projects premises ID, movement count and certificate ids (`foundation.ts:317-321`), standstill (`:328`) and withdrawal (`:329-338`). `get_livestock_movements` pages bounded history. Cap single-sourcing is the only blemish (MV-01).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Movements/certificates observable | source-verified | `foundation.ts:317-321`, `livestock-movements.ts#movementPage` |
| Two caps | source-verified | `livestock-cohorts.ts:70`, `livestock-movements.ts:25` |

Finding MV-01 (medium). No runtime probe.
