# Gate 10 — Repeatable and economical

**Gate verdict: PARTIAL.** The haul loop terminates and guards fail closed; sunk freight and the missing contamination/spill seams are economic leaks.

## Repeatability (source-derived)

- Haul orders complete and release the truck; the received lot is idempotent.
- Guard paths fail closed: unknown field/lot, insufficient inventory, reserved lot, slot required, insufficient funds, payload/GVW/axle, no capable equipment, double booking, activation rejection (freight not charged in that branch).
- Truck operations have their own slot count; the second truck adds a slot.
- No unbounded loop found in haul/elevator paths.

## Economics

| Item | Effect | Source |
|---|---|---|
| Opening truck | condition 60, 6,500 h, 300 L, 0.35 L/km | `equipment.json#starting_fleet` |
| Freight | `freightCostCents(distance, loads)` charged at booking | `haul_load` |
| Handling fee | 3c/bu at receipt | [[src/farmbench/engine/elevator.ts#haulHandlingFeeCents]] |
| Spring axle | 15,000 lb/axle in Feb–Apr → ~803 bu max vs 892 bu payload | `haulLoadGate` |
| Second truck | $45,000 new / $1,012.50 month lease, 7-day lead | catalog |
| Refused delivery | freight sunk, grain stays, must rebook | `applyHaulWorkOrder` |
| Trailer cleanout | 5,000c, unreachable | crop-haul |

Support cost is separate from economic result. The economic result is positive for legal, booked hauls and negative under refused deliveries or spring overloads.

## Evidence

Source-verified. Second-season execution: **not re-probed**.
