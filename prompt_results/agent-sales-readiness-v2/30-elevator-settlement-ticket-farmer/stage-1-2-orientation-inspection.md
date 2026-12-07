# Stage 1-2 - Orientation and inspection

Are lot moisture, dockage and defect flags visible before a haul, and does `inspectionDefectReveal` change the grade the elevator sees?

## Evidence matrix

| Item | Source symbol | Evidence class | Result |
|---|---|---|---|
| Lot moisture/grade/dockage preview | `buildSalesObservationSlices` [[src/farmbench/engine/observe-views.ts#buildSalesObservationSlices]] lines 816-866 (`moisturePct`, `mycotoxinRiskIndex`, `crackedGrainPct`, `binMixingDockagePct`, `dockagePct`, `inspectionRecommended`) | source-verified | Works |
| Pre-sale inspection quote | `quote_elevator_inspection` logistics.ts:2195-2254 (read-only, no cash/inventory) | source-verified | Works |
| Reveal function | `inspectionDefectReveal` [[src/farmbench/engine/elevator.ts#inspectionDefectReveal]] (elevator.ts:775-833) | source-verified | Seeded draw |
| Consumed by settlement | logistics.ts:1683-1692 (call), 1695-1705 (downgrade one rung), 1834/1939 (dockage line) | source-verified | Changes grade + ticket |
| `inspect` flag | logistics.ts:2053 echoes `inspect` as an ignored arg; description at 1375 says "inspect=true adds a seeded defect reveal" | source-verified | **Drift (Low)** |

## Trace

The reveal rate is `min(0.5, 0.03 + max(0, moisture-15)*0.01 + (held>48 ? 0.02 : 0) + min(0.5, cracked)*0.2)` (elevator.ts:807-816). The draw is on the `events` stream keyed by `inspection_defect:<lotId>` (817-823), so it is deterministic per seed/day. When revealed, the settlement grade moves one step down `BIN_GRADE_LADDER` and a `INSPECTION_DEFECT` notice is emitted (logistics.ts:1990-2003).

## What is broken/missing

The seeded draw runs unconditionally; `inspect` does not turn it on. The description at 1375 is misleading even though `quote_elevator_inspection` (2201) correctly says incoming inspection always runs. See E30-1.
