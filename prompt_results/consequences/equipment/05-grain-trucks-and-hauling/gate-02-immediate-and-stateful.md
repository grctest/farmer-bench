# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | `haul_load` |
| Handler | `logisticsToolEntries` |
| Engine mutation | source lot quantity reduced, received lot `L-<order.id>-ELEV` created with provenance (harvest report, wet-holding hours, drying fee, origin structure), `elevator.tickets` incremented, handling fee debited to storage / credited cash, truck progress/distance stamped |
| Persisted state | inventory, tickets, truck `chargedDistanceKm`, odometer |
| Observation | partial load reports bushels still present |
| Recovery | follow-up haul |
| Buyer/disposal gate | received lot carries provenance |
| Ledger/NAV | `bushels x ELEVATOR_HANDLING_CENTS_PER_BU` once |
| Exact source symbol | `crop-haul.ts#applyHaulWorkOrder`; `#haulReceiptLotId` |
| Evidence class | source-verified |

**Verdict: PASS.**
