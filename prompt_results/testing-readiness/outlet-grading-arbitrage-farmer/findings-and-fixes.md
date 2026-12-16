# Findings and fixes - outlet-grading-arbitrage farmer

Ranked by severity; all evidence source-verified in this checkout. No runtime
probe was possible (Bun is not installed in this environment).

| Id | Severity | Finding | Fix |
|---|---|---|---|
| F1 | Medium | Per-point moisture dockage and scale shrink apply only at the elevator (`src/farmbench/engine/elevator.ts#buildSettlementTicket` via `buyer.moistureDiscountCentsPerPoint` and `applyScaleShrink`). Spot, direct, specialty, florist and processing outlets call `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, which applies only the shared grade haircut (e.g. `high moisture` 12%) and the barley/dry-bean docks. A lot at, say, 20% moisture is priced with one flat haircut outside the elevator rather than per point, so the outlet ranking can be driven by a missing dock rather than quality. | Add a shared moisture dock to `settledLotPriceCents` (per-point over the catalog drying gate, using the same crop handling profile) or pass the elevator's dock inputs into every outlet; alternatively document in `lat.md/marketing-channels.md#Elevator and freight` that per-point dock/shrink is elevator-only and ensure the grade haircut is calibrated to cover it. |
| F2 | Low | Grade coverage is by inspection: an emitted grade absent from `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` silently takes `DEFAULT_GRADE_DISCOUNT` (0.05). The table is manually kept in step with emitters. | Add a test that every grade literal returned by `harvestGrade`, flower grading, honey grading and livestock grading resolves to an explicit entry, failing on the default fallback for a known emitter. |
| F3 | Info | The elevator's buyer moisture discount is a catalog buyer field (`elevator.ts:517`), so different elevators can dock differently - intended competition, but it also means the "same lot" comparison depends on which elevator is chosen. | Document the per-buyer dock in `lat.md/marketing-channels.md#Elevator and freight` and expose it in `get_elevator_matrix` so the agent can compare it. |

## What held

- One canonical grade table (`CANONICAL_GRADE_DISCOUNTS` === `GRADE_DISCOUNTS`)
  and one settlement helper across crop, flower, livestock, fish, lease and
  logistics outlets.
- Persisted holds, quarantine, residue tests and withdrawal probes block every
  outlet through `lotConsumptionBlock`/`sharedOutletLotBlock`.
- Bushel-only and bunch-only unit gates refuse mismatched lots; the sale
  redirect is advisory and mutates nothing.
