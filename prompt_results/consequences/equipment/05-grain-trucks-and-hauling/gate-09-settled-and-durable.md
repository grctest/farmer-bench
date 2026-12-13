# Gate 9 — Settled and durable

**Gate verdict: PASS for receipt/fee/freight once-posting; PARTIAL for freight reversal and spill settlement.**

## Posting inventory (source-verified)

| Leg | Posting | Once guard | Durability |
|---|---|---|---|
| Freight at booking | `marketing`/cash | booking-time only; no reversal on cancel/refusal | journal |
| Handling fee at receipt | `storage`/cash 3c/bu | deterministic receipt id `L-<order.id>-ELEV` | journal + inventory |
| Trailer cleanout | `storage`/cash 5,000c | `trailer-cleanout:<machine>:<year>:<day>` | journal (unreachable) |
| Trailer cleanout record | bed history | same-day same-cost guard | `extendedSystems.trailerBeds` |
| Truck fuel/wear | `fuel`/inventory or cash; `repairs`/cash | per progressed pass | journal |
| Repair | `repairs`/cash/inventory | `repairLedgerOnceKey` | journal |
| Machine fire/leak | `losses`/cash | per-event keys | journal |
| Haul spill | **no posting path** | n/a | n/a |
| Elevator ticket | `elevator.tickets + 1` | receipt id | state |

## Duplicate-hook checks

- The haul completion is guarded by `hasHaulReceipt`, so the two completion hooks (field operation and crop work order) cannot mint a second receipt, ticket or fee.
- Partial hauls keep the source lot remainder and produce one receipt for the moved quantity.
- The delivery booking that covered the haul is removed on success so the Night pass cannot charge it as missed.
- Freight has no once-key but is posted once per `haul_load` call; a replay of the tool call would post again (tool calls are not replayed by the engine, but an agent retry can).

## NAV reconciliation

The source lot value is split proportionally; the received lot carries the moved value; the handling fee reduces cash once. No double counting found. Freight remains an expense with no asset.

## Evidence

Source-verified. Replay execution: **not re-probed**.
