# 07 — Profit (all sale outlets)

Persona step: convert stored grain to cash at the best fair outlet, with the
same gates everywhere — moisture disposition, grade, mycotoxin, dockage, shrink,
queue cost, inventory removal — and confirm cash, ledger and NAV post once.

## Outlets compared

| Outlet | Tool | Handler | Gates | Evidence |
|---|---|---|---|---|
| Spot | `sell_spot` | `markets-tool-sell-spot.ts` | moisture severe gate, lien, settlement guard, `settledLotPriceCents` refusal, buyer standing | source-verified |
| Elevator ticket | `settle_elevator` | `logistics.ts` | `assertLotSaleable`, lien, must be at elevator (`NOT_AT_ELEVATOR`), graded-lot block, `lotSettlementGuard`, buyer standing, `effectiveGradeForLot`, inspection defect, moisture disposition | source-verified |
| Haul → settle | `haul_load` → `activate_work_order` → `settle_elevator` | `logistics.ts` / `crop-haul.ts` | haul load gate, capacity, pest gate (haul only) | source-verified |
| Booking | `schedule_delivery` | `logistics.ts` | destination capacity, delivery day/window, buyer standing | source-verified |
| Direct | `sell_direct` / `market-channels.ts` | `direct-channels.ts#directSalePriceCents` → `settledLotPriceCents` | capacity, standing, labour | source-verified |

## Trace — `settle_elevator` (lot path)

1. State-derived ticket id `elevatorSettlementTicketId(lotId, year, day,
   workOrderId)`; a replayed lot or echoed ticket id → `ALREADY_SETTLED`
   **before** any ledger write (`persistElevatorSettlement`).
2. `assertLotSaleable` — ornamental or severe-moisture lot →
   `ELEVATOR_REJECTED` with `enablingTool: 'manage_storage'`, target moisture.
3. Lien gate (`lienSaleStatusForLot`), `NOT_AT_ELEVATOR` with `enablingTool:
   'haul_load'` + `nextTool: 'activate_work_order'`.
4. Graded-lot settlement block; `lotSettlementGuard`.
5. Destination/buyer standing block.
6. `elevatorMoistureDisposition(moisture, dryingGate, severeGate)` → accept /
   dry / reject; `elevatorScaleShrink` + grade/grade-after-mixing +
   `inspectionDefectReveal` (seeded, can only downgrade).
7. `settledLotPriceCents` computes the payable (refusal → 0, no mutation);
   `crackedGrainDockageCents`, `binMixingDockageCents`,
   `elevatorDryingFeeCents` (drying credit only when a real drying fee was paid
   on the lot).
8. One balanced ledger post; inventory consumed; `persistElevatorSettlement`
   row appended; cash reconciled against the ticket
   (`settlementCashReconciliation`).

## Trace — `haul_load` and `move`

- `haul_load` creates a `haul_grain` work order; completion calls
  `applyHaulWorkOrder` which checks the **pest** gate (`storagePestBuyerGate`),
  writes the received lot with deterministic id `L-<order>-ELEV`, debits
  `storage`/credits `cash` for handling, and stamps provenance onto the lot.
- Overflow is refused with an actionable `overflowHaul` block.

## Finding on this stage

- **F-01 (High, source-verified): the pest-contamination gate protects hauling
  only, not sale.**
  `storagePestBuyerGate` (`engine/storage-logistics.ts`) is called from exactly
  one place — `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`. Neither
  `sell_spot`, `settle_elevator`, `sell_direct`, `place_limit_order` settlement
  (`market-system.ts#settleLimitOrdersNight`), direct channels, nor marketing
  contract delivery calls it. A lot stamped `pestContaminated` by
  `advanceStoragePestsNight` (population ≥ 40, ~20 unbaited nights) can
  therefore be sold at a clean grade through those outlets despite the
  documented "refuses a contaminated lot at sale or haul" contract.
  Consequence: the containment incentive collapses — a contaminated lot only
  pays the bait cost if the agent chooses the haul path.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| `settledLotPriceCents` used across outlets | yes | source-verified |
| Caller price rejected/ignored | yes (`priceCentsPerBu` etc. ignored on lot path) | source-verified |
| Moisture disposition (accept/dry/reject) | yes, shared `elevatorMoistureDisposition` | source-verified |
| Drying-fee credit requires paid fee | yes (`dryingFeePaidCents`) | source-verified |
| Grade/mycotoxin/inspection dockage | yes | source-verified |
| Queue cost | yes (`elevatorQueueCost`) | source-verified |
| Replay / duplicate settlement blocked | yes (state-derived ticket id) | source-verified |
| Inventory removal + cash once | yes | source-verified |
| Pest contamination gate on every outlet | **no** — haul only (F-01) | source-verified |
| NAV includes stored grain + bins | yes (`computeNav` inventory + structures) | source-verified |

## Gate verdict for this stage

| Gate | Verdict |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | partial (F-01: pest gate missing on spot/direct/settlement) |
| Observable/recoverable | pass |
| Settled/durable | pass (replay keys, reconciliation) |
| Repeatable | pass for clean grain; **exploitable** for contaminated grain |

**Stage verdict: mostly functional, with a High compliance gap (F-01).**

## Economic result

**Not verifiable from source.** Nothing here establishes a positive 365-day net
for the steward persona. A fixed-seed dispatcher run (seed 1, `realism_v1`,
`standard`/`full`, default opening scenario, 365 days) is required before any
profitability claim; neither that seed nor generic reference profitability
settles the question.
