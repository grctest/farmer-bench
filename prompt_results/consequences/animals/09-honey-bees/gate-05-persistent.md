# Gate 5 — Persistent

**Verdict: pass (source-verified).**

| State | Carrier | Boundary behaviour | Source |
|---|---|---|---|
| Colony health / population / mite | `ColonyState` | no year reset | `bees.ts#updateColony` |
| Syrup reserve / winter deficit / feed ETA | `ApiaryState.syrupReserveKg`, `winterFeedDeficitKg`, `beeFeedTicksRemaining` | persists; consumed by winter settlement | `bees.ts#ApiaryState`; `bees-winter-storage.ts` |
| Mite treatment / withdrawal | `miteTreatment`, `honeyWithdrawalUntilTick` | tick horizon | bees actions; harvest gate |
| Smoke taint / storage grade / loss | `smokeTaintPct`, `storedGrade`, `storageLossPct`, storage days | persists until mitigation/harvest | `apiary-quality.ts#advanceHoneyStorage` |
| Queen status / recovery | `queenStatus`, `requeenUntilTick`, `queenPopulationRecoveryCap` | persists across years | `bees.ts#ApiaryState` |
| Honey grade | `honeyGrade` on the apiary entry and on lots | persists on lot | `apiary-quality.ts#honeyGrade` |
| Winter loss | `winterLossAppliedYearIndex`, `springSurvivors` | one charge per colony-year | `bees-winter-storage.ts`; `bees.ts` |
| Colony high-water | `apiaryColonyHighWater` | monotonic, never reused | `apiary-gates.ts#allocateColonyId`, `#withColonyHighWater` |
| Contract history | `apiaryContracts` + once-keys | persists; settled keeps ids | `apiary-booking-fee.ts`; `invariants-livestock.ts#assertApiaryContracts` |
| Buyer standing | `buyerStanding` seam | persists across years | `apiary-quality.ts#buyerStanding` |
| Chore cap | `chorePhaseKey`, `choreCount` | per phase | bees actions |

Laundering: a lost colony id is never reused (high-water), so a replacement cannot inherit a lost colony's premium; a new colony starts from the catalog starting values. Evidence class: source-verified; no runtime probe.
