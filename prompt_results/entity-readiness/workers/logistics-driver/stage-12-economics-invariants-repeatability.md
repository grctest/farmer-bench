# Stage 12 - Economics, profit, invariants and repeatability

Stage verdict: **Not verifiable** economically; **Partially functional** technically.

No fixed-seed 365-day driver season was run. Technical support and economic viability are reported separately.

## Technical support

| Seam | Invariant |
|---|---|
| Worker and seams | [[src/farmbench/engine/state/invariants-foundation.ts]] bounds worker fields, `cdlExemptMiles` below 150, and `haulReview` shape (505-540). |
| Load / inventory | Inventory lots are non-negative and reconciled by the hub; the received lot keeps the source value (crop-haul.ts:596-620). |
| Ledger | [[src/farmbench/engine/ledger.ts#postLedgerEntry]] balances each posting; cash equals the ledger cash balance. |
| Hub | [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] on the Night close and snapshot reads. |
| Durability | Clock rolls at day 365 (clock.ts:100-130); the haul receipt id is order-id keyed, so a year boundary cannot double-settle. |

## Source-derived economics (not a run)

- Freight is `distanceKm * truckLoads * 185 c/km` (elevator.ts:104-112) charged at booking; the
  driver's wage is separate (`logistics` band 1700-3000 c/hr) and settles through payroll.
- Truck loads use `truckCapacityBu()` at 56 lb/bu (elevator.ts:88-95), so a 60 lb/bu crop is
  over-loaded per load (LOG-01) - this affects both freight count and safety gates.
- Queue idle is 4,500 c/h (elevator.ts:45-46): a 500 bu receipt at 500 bu/h waits 1 h, so the fee is
  real where posted but absent on the haul path.
- No reference/scripted profit was used; driver profitability is neither confirmed nor refuted.

## Repeatability

Worker skill, certifications, performance and fuel are persisted on `WorkerState` / machine state
and carry across the year boundary; the second-season path is source-verified but not run.
