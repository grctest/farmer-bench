# Gate 9 — Settled and durable

| Field | Value |
|---|---|
| Engine symbols | `[[src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder]]` receipt idempotency (`haulReceiptLotId`, `hasHaulReceipt`), `[[src/farmbench/engine/elevator.ts#ELEVATOR_HANDLING_CENTS_PER_BU]]`, `[[src/farmbench/engine/ledger.ts#postLedgerEntry]]` |
| Once keys | deterministic received lot id `L-<order.id>-ELEV` |
| Evidence class | source-verified |

Assessment: strong. The deterministic lot id is the idempotency key across the two completion hooks, so a duplicate haul completion cannot mint a second lot or handling fee (`crop-haul.ts:454-471`).
