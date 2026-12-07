# Stage 6: Sale and processing

Live-animal, auction, carcass and value-added pork outlets with shared gates.

Setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime not re-probed.

## Evidence matrix

| Field | Value |
| --- | --- |
| Public tool/action | `manage_livestock action=sell/auction`, `send_to_processing`, `manage_livestock action=collect product=pork unit=kg`, `sell_product product=pork`, `process_livestock`, `build_processing_line`, `process_value_added_batch`. |
| Schema | product/unit constrained; integer head/lot quantities. |
| Registration/availability | `registry-livestock-sales.ts#sellLivestockProduct`, `speciesForLivestockProduct`; `markets.ts#sell_product`. |
| Handler | `livestockSaleGate`, `checkLivestockSaleAllowed`, `issueMovementCertificate`, `swineCarcassGrade`. |
| Engine mutation | herd down, inventory lot up, cash up. |
| Scheduler/Night caller | processing Night advances batches (`advanceProcessingNight`). |
| Persisted state/invariants | inventory lots, receivables; `assertLivestock`. |
| Observation/alert | processor queue and slot notices. |
| Ledger/NAV | sale cash and inventory value. |
| Source symbol | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`. |
| Evidence class | source-verified. |

## Trace

1. Tool/schema: outlets exist for live sale, auction, carcass, collect and product sale.
2. Registration: distinct entries; `sell_product` is availability-gated.
3. Availability: livestock domain plus value-added inventory for `sell_product`.
4. Handler: every outlet funnels through the authoritative gate.
5. Engine mutation: herd/lot/cash.
6. Night: processing batches.
7. Invariants: validated.
8. Observation: queue/slot notices.
9. Ledger: one posting per sale.
10. Evidence: source-verified.

`send_to_processing` is carcass delivery, not curing; curing goes through `process_livestock`/`build_processing_line`/`process_value_added_batch` then `sell_product`. Swine carcass grading uses persisted weight/condition/health (`livestock-processing.ts:357-390`).

## Verdict

Fully functional in source. Gate parity across outlets is source-consistent. Runtime not re-probed.
