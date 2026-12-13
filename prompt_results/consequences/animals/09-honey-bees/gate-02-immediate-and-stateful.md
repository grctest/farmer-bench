# Gate 2 — Immediate and stateful

**Verdict: pass (source-verified).**

| Trigger | First material mutation | Exact source symbol | Persistence site |
|---|---|---|---|
| Mite load above threshold | `healthPct -= 0.5` per tick while `miteLevel > 0.5`; `+1` recovery at/below | `bees.ts#updateColony` (:428-458); `bees-mite-constants.ts#MITE_HEALTH_DEBIT_THRESHOLD` | colony health/mite |
| Mite growth | `miteLevel = min(1, mite + growth × healthFeedback)` | `updateColony` | colony mite |
| Winter feed short | feed ETA ≤ 0 outside nectar season | `bees-winter-storage.ts#settleApiaryWinterAndStorage` | `starvationTicks`, health, population |
| Autumn/spring deficit | health `-shortfallFraction*100`, population cut | `bees-winter-storage.ts` (:56-70) | health/population |
| Smoke exposure | `smokeTaintPct` up; health debit for excess | `apiary-quality.ts#smokeHoneyTaintRisk`; `bees-winter-storage.ts` | taint |
| Honey storage | `storageTempC/HumidityPct/Days`, `storageLossPct`, `storedGrade` | `apiary-quality.ts#advanceHoneyStorage`, `#apiaryStorageQuality` | apiary seam |
| Harvest | honey lot appended, bucket reduced, last-harvest stamp | `registry-apiary-harvest.ts#harvestApiaryHoney` | inventory + seam |
| Treatment | `miteTreatment`, `honeyWithdrawalUntilTick` | bees actions | treatment seam |
| Queen failure | `queenStatus` queenless; weekly population loss | `updateColony`; `apiary.json` queen values | queen seam, population |
| Split | daughter colony `B-<n>` and high-water | `apiary-gates.ts#allocateColonyId`, `#withColonyHighWater` | apiary array |
| Contract | contract record + deposit | `registry-apiary-contracts.ts#manageApiaryContracts` | `apiaryContracts` |
| Hive move | `hiveMoveStress` health loss | `bees.ts#hiveMoveStress` (:582) | health |
| Siting hazard | `sitingHazardFactor`; herd health per tick | `apiary-quality.ts#assessHiveSiting`; `bees.ts`:1273-1274, :1819-1831 | seam + herd health |

No trigger mutates only a notice. Evidence class: source-verified; no runtime probe.
