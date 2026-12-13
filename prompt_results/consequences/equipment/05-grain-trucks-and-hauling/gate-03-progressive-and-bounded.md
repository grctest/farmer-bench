# Gate 3 — Progressive and bounded

**Gate verdict: PASS for load, wear, fuel and queue bounds; FAIL on the shared service full-heal.**

## Bounded quantities (source-verified)

| Quantity | Formula | Clamp |
|---|---|---|
| Payload | `payload_tons × 2,000 / 56` bu (25 t → 892 bu) | hard gate |
| GVW | `bushels × 56` vs 80,000 lb | hard gate |
| Spring axle | `ceil(loadLb / 3)` vs 15,000 lb (Feb–Apr) | hard gate |
| Haul distance | fixed per destination 12–42 km ([[src/farmbench/engine/crop-haul.ts#recordedHaulDistanceKmBasis]]) | table |
| Truck road burn | `km × 0.35 L/km × loads × (1 + terrain)` | catalog rate |
| Wear | `min(5, hours × wearFactor × 0.1 × weather)` | 5 |
| Handling fee | 3 cents/bu | fixed |
| Elevator queue | `elevatorQueueCost(queuedBu, bushels)` | queue math |
| Trailer carryover dock | 2% | would be bounded if reachable |
| Truck age at auction | hours/1,000 or calendar years | floor 0.4 |

## Bounded-reset check

- **FAIL (shared F1):** `runScheduledMaintenance` restores condition 100 and
  clears `outOfService` at a flat fee
  ([[src/farmbench/engine/machinery-system.ts#createMachinerySystem]]).
- Haul receipt is single-shot per order id; no unbounded duplication.

## Evidence

Source-verified. Seeded queue/draw outcomes: **not re-probed**.
