# Stage 6 — Settlement

**Gate verdict: functional in source.** Loss-adjusted yield, grade, cracked-grain report, lot quantity/value, fuel/wear/repair ledger and NAV all trace to persisted state, and cracked grain reaches cash at every grain outlet that reads the harvest report.

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Loss-adjusted yield | `harvestedYield` (`engine/yield.ts`) with moisture/shatter factors (`crop-completion-harvest.ts:597-602`) | source-verified |
| Combine loss | `combineLossFromSettings` (`harvest.ts:355`) → rotor loss capped 25%, cracked capped 0.5 (`:405-406`), dockage `price × cracked × 0.5` (`:407`) | source-verified |
| Lot creation | `harvestToInventory` (`harvest.ts:811`) mints integer quantity and value net of mismatch dockage; `combineLossApplied: true` at `crop-completion-harvest.ts:1319` | source-verified |
| Cracked-grain report | `harvestReport.crackedGrainPct` (`harvest.ts:154-158`; `crop-completion-harvest.ts:1354-1368`); > 0.08 downgrades to `sample` (`:1256`) | source-verified |
| Sale dockage | `crackedGrainDockageCents` (`engine/elevator.ts:354`) charged at elevator (`tools/registry/logistics.ts:1667-1750`) and reflected in spot/specialty via the shared settlement price | source-verified |
| Grade/test weight | `harvestGrade` (`harvest.ts:275`), `moistureDiscountCents` (`:300`); `effectiveGradeForLot` (`drying.ts:970`) at sale | source-verified |
| Fuel/wear/repair ledger | Scheduler posts fuel and wear (`lat.md/scheduler.md#Scheduling loop`); repair postings `machinery-repair.ts:307`; shop `shop.ts:425` | source-verified |
| NAV | `computeNav` (`scoring.ts:782`); machines/structure/inventory priced from persisted condition and value | source-verified |
| Outlet parity | `settledLotPriceCents` shared by elevator, spot, specialty and channels (`market-sale-paths.ts:396`) | source-verified |
| Invariants | `assertStateInvariants` (`engine/state/invariants.ts:118`) | source-verified |
| Gate verdict | Functional in source | source-verified |

## Notes

- Header/rock consequences reach cash: mismatch dockage is deducted at the mint (`harvest.ts:908-914`); rock damage is a repair/posted cost and downtime removes the machine from capacity.
- Cracked grain reaches sale because the elevator reads `lot.harvestReport?.crackedGrainPct` (`logistics.ts:1668-1669`) and the observation slice publishes it (`observe-views-slices.ts:285-328`).
