# Stage 5 — Ticket build

Design intent: `finance#Ledger` and `marketing-channels#Elevator and freight` require a line-item ticket built from the real lot and reconciled to cash.

**Status: works. (source-verified)**

`buildSettlementTicket` (`src/farmbench/engine/elevator.ts:871-935`) builds named lines for gross, certification premium, shrink, drying, grade discount, cracked-grain, bin-mixing, mycotoxin, inspection-defect and queue-idle dockage (`:881-934`), with `netCents = max(0, gross + deductions)` (`:933`).

Live caller: `settle_elevator` at `tools/registry/logistics.ts:1826-1838` constructs `SettlementTicketInput` from the actual lot's quantity, shrink, drying fee, `gradeHaircutCents`, dockages, queue cost and certification premium; the lot is found by id from `state.inventory` (`:1352-1358`), so no fabricated lot is used. `settlementCashReconciliation` (`engine/elevator.ts:1095-1104`) is called at `logistics.ts:1844-1850` with `cashPosted = accountBalanceCents(after) − accountBalanceCents(before)`; a variance returns `SETTLEMENT_RECONCILIATION_FAILED` with unchanged state (`:1851-1863`) — a real fail-closed guard.

**No finding.**

Live chain: `settle_elevator` (`:1826`) → `buildSettlementTicket` (`elevator.ts:871`) → `settlementCashReconciliation` (`elevator.ts:1095`, called `logistics.ts:1847`).
