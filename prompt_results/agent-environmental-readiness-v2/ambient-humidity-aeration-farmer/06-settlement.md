# Stage 6 — Settlement

Question: are final moisture and heat damage reflected in delivered bushels and revenue?

## What works

- **source-verified** aeration rewrites the lot moisture and the `storageQuality.moisturePct` copy
  together (`drying.ts:2240-2262`), so Night pricing and the sale path read the same number; a
  moisture-harvest lot counts shrink when dried below its starting moisture
  (`quantity = qty × (100 − old)/(100 − new)`, `:2217-2222`).
- **source-verified** `effectiveGradeForLot` is the single sale-grade gate at every outlet
  (`drying.ts:1382-1473`; callers `markets.ts:865`, `markets.ts:1037`, `markets.ts:811`,
  `logistics.ts:1741`, `market-channels.ts:187`) and `settledLotPriceCents` applies the canonical
  discount (`market-sale-paths.ts:476-529+`), so moisture and grade haircuts reach revenue once.
- **source-verified** the aeration fan cost and the dryer fuel cost post balanced ledger entries
  immediately (`drying.ts:2201-2209`; `storage.ts:1407-1436`).

## Gaps

- **source-verified (High, AHA-08)** the `grainTemperatureC` value written by aeration is ambient
  air, and `effectiveGradeForLot` → `ownMycotoxinRiskIndexForCoStorage` → `lotBinTemperatureC`
  (`drying.ts:1464-1472`, `:1561-1575`; `food-safety.ts:330-333`) uses it as grain temperature.
  Aeration therefore changes the sale-grade outcome via the weather, not the grain, and can
  suppress the sample-grade gate on a cool day.
- **source-verified (Medium, AHA-02)** aeration's grade update uses `grainGradeAfterDrying` and
  `gradeValueRetention`, a second grade path beside `effectiveGradeForLot` (`drying.ts:2210-2227`,
  `:760-766`); the two can disagree on an unusual grade, and rewetting leaves quantity unchanged so
  the water mass is added without a ledger or shrink adjustment.
- **source-verified (Medium, AHA-05)** the persisted aeration equilibrium lowers the mycotoxin
  index used for settlement (`drying.ts:1285-1287`, `:1347-1354`), even when the lot barely moved
  and without expiry.

## Fix

- Route the post-aeration grade through `effectiveGradeForLot` and adjust quantity symmetrically
  when moisture rises (or refuse rewetting).
- Never feed aeration air into the grain-temperature field; keep the settled bin temperature
  separate.
- Expire the aeration equilibrium target by day/crop/air.
