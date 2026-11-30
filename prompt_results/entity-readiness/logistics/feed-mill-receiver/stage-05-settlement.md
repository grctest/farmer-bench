# Stage 05 — Settlement

**Stage verdict:** Functional (**source-verified**); runtime not probed.

| Claim | Source | Evidence |
| --- | --- | --- |
| Delivery consumes capacity once on canonical key | `logistics.ts:642-689` | source-verified |
| `buildSettlementTicket` prices freight/proceeds | `engine/elevator.ts:871`, used at `:1202` | source-verified |
| Ledger posts freight and proceeds once | `engine/ledger.ts#postLedgerEntry`; logistics delivery settlement | source-verified |
| NAV counts the lot once | `engine/scoring.ts#computeNav` | source-verified |
| Stale booking cannot reserve twice | canonical key + `SLOT_FULL` + idempotency | source-verified (structure) |

**Trace:** delivery → `SLOT_FULL` gate → work order → Night settlement → `buildSettlementTicket` → ledger → `computeNav` → year boundary. No caller label drives the settlement amount.

**Findings:** none. Runtime durability **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `elevator.ts#buildSettlementTicket`, `SLOT_FULL gate`, `computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.
