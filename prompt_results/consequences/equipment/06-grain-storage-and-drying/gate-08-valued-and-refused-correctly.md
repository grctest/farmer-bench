# Gate 8 — Valued and refused correctly

**Gate verdict: PASS for grain lot grade/moisture/pest and storage structure valuation; PARTIAL where cleanup/refusal state cannot resolve.**

## Valuation truth (source-verified)

| Outlet | Basis | Refusal / discount | Source |
|---|---|---|---|
| Grain sale | `settledLotPriceCents` with grade discounts and moisture shrink | grade haircut | [[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]] |
| Lot grade | `effectiveGradeForLot` (moisture, mycotoxin, heat, storage aging, mixing) | sample/feed downgrade | [[src/farmbench/engine/drying.ts#effectiveGradeForLot]] |
| Elevator receipt | `settlementGradeAfterStorage`, `elevatorMoistureDisposition` | moisture/grade discount | [[src/farmbench/engine/elevator.ts]] |
| Pest-contaminated lot | `storagePestBuyerGate` | refusal with bait/clean enabling tool | [[src/farmbench/engine/storage-logistics.ts#storagePestBuyerGate]] |
| Structure sale | `resaleValueAtCondition` → `machineSaleQuoteCents`/auction | condition discount | [[src/farmbench/engine/machinery.ts#resaleValueAtCondition]] |
| NAV | structure basis + asset value; machine resale | failed/damaged structure lower | [[src/farmbench/engine/scoring.ts#computeNav]] |

## Gaps

- A dust-refused bin cannot be cleaned, so its lots keep the refusal and the structure keeps the damage indefinitely (P6-01).
- Explosion liability posts to `accounts_payable` and stays as an obligation (NAV subtracts it).
- A broken persisted dryer cannot be serviced, so drying capacity refusal has no legal resolution (P6-02).

## Evidence

Source-verified. Buyer behavior: **not re-probed**.
