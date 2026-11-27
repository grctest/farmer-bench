# Stage 5 — Ticket build

**Status: works; the real lot is priced and the ticket is reconciled to cash.**

`buildSettlementTicket` (`src/farmbench/engine/elevator.ts:871-935`) builds named line items for gross, certification premium, moisture shrink, drying, grade discount, cracked-grain dockage, bin-mixing dockage, mycotoxin dockage, inspection defect and queue idle (`:881-934`). `netCents = max(0, gross + deductions)` (`:933`), where deductions are negative whole cents — no hidden rounding.

Live caller: `settle_elevator` at `tools/registry/logistics.ts:1826-1838` constructs `SettlementTicketInput` from the actual lot's `quantity`, `settlement.shrinkQuantityBu`, `dryingFeeCents`, `gradeHaircutCents`, `crackedDockage`, `mixingDockage`, `inspectionDockage`, `queueCostCents` and the certification premium. The lot is found by id from `state.inventory` at `:1352-1358`, so no fabricated lot is used.

`settlementCashReconciliation` (`engine/elevator.ts:1095-1104`) is called at `logistics.ts:1844-1850` with `cashPosted = accountBalanceCents(after) - accountBalanceCents(before)`. If the ticket net and posted cash differ, the tool returns `SETTLEMENT_RECONCILIATION_FAILED` with untouched `state` (`:1851-1863`) — a genuine fail-closed guard, not a notice.

**No finding.** Live-caller chain: `settle_elevator` (`:1826`) → `buildSettlementTicket` (`elevator.ts:871`) → `settlementCashReconciliation` (`elevator.ts:1095`, called at `logistics.ts:1847`). Source-verified, not runtime-probed.
