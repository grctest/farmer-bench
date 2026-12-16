# Stage 6 — Settlement

Question: does `settleDueForwardContracts` post real cash or a receivable for each variant?

## What works

- **source-verified** `settleDueForwardContracts` runs on the Night finance path and selects open contracts whose delivery slot/day is due (`marketing-contracts.ts:1070-1085`).
- **source-verified** It delivers real inventory through `sellSpotLot` with a per-lot quality-adjusted price, shrink, drying fee and `cash` or `receivables` settlement (deferred-pay uses receivables, `:1250-1280`).
- **source-verified** Deferred-pay receivables are paid on their payment day through the due-payment loop (`marketing-contracts.ts:840-905`), with the buyer-default haircut if the marker is present.
- **source-verified** A blacklisted buyer blocks settlement with a persisted notice and no shortfall penalty (`:1085-1105`).
- **source-verified** Delivered quantity, gross quantity, shrink, drying, revenue, receivable and settlement are written back to the contract (`:1290-1350`).

## What is broken

- **source-verified** The buyer-default marker that would trigger the deferred-pay haircut is never written by the ordinary workflow (see prompt 35), so the deferred-pay default branch is unreachable.
- **source-verified** Settlement posts cash/receivable at the delivery slot, not at the signing offer; a contract that is never delivered still sits open until the shortfall path runs at delivery.

No double-post found: each contract is settled once and its status updated.
