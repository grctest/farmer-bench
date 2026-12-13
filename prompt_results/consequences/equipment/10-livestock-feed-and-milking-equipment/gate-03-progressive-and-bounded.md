# Gate 3 - Progressive and bounded

Health/SCC, spoilage, temperature, wear, breakdown hazard and debt worsen with
elapsed time under explicit clamps and integer settlement.

## Bounded curves (source-verified)

- `missedMilkingFactor`: -15% per missed session, bounded at 3 misses.
- `mastitisSccUplift`/`milkSccDiscountFactor`: SCC discount is a bounded factor;
  `milkAndBlock` uses identical thresholds for collect and sell.
- `nextTankTempC`: passive heat leak toward ambient, bounded by cooler capacity
  and `TANK_TEMP_FULL_DUMP_C` (9 C) for a full dump; `TANK_TEMP_SAFE_MAX_C` 4 C.
- `tankDumpShare`: 0..1 graded share; production scales `(1 - share)`.
- `milkSpoilageShare`: 0..1 from warmth and hours uncollected.
- `potato`/machine wear: capped at 5 points per pass; breakdown hazard capped
  0.25 standalone / 0.6 combined.
- `tmrCalibrationDebitPct`: fixed 0.1, bounded so it cannot zero production.
- Feed hazard: catalog-bounded per product/species; bunk space and sorting waste
  are percentages.
- Upkeep/deferred debt: time-weighted with a yearly cap.

## Verdict

Progressive and bounded with no instant reset found in source.
