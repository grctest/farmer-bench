# Gate 7 - Recoverable at real cost

Feed, treat, requeen, split, reposition, clean storage and harvest-after-withdrawal must be reachable,
bounded and charged once.

| Recovery | Bound / cost | Evidence |
|---|---|---|
| Feed | `sugar-syrup` supply, winter ration via `settleApiaryWinterAndStorage` | bees-winter-storage.ts:14-144 |
| Treat mites | `mite-treatment` dose + `honeyWithdrawalUntilTick`; split gate blocks inside withdrawal | apiary-gates.ts:104-109 |
| Requeen | `queenStatus` / `requeenUntilTick` / recovery cap | bees.ts:263-265 |
| Split | `splitGate` requires queenright, population >= 10k, health >= 50, syrup >= 5 kg, season window | apiary-gates.ts:87-124 |
| Reposition | `repositionCost` + `hiveMoveStress` (unplanned 3 hp, daylight night-move 1 hp) | apiary-quality.ts:635-652; bees.ts:486-595 |
| Clean storage | `SMOKE_TAINT_MITIGATION_PCT = 25` per action | bees.ts:97-98; bees-winter-storage.ts:90-93 |
| Harvest after withdrawal | Withdrawal tick gate | apiary-gates.ts:104-109 |
| Sell / dispose | Live sale at book value; dead write-off | bees.ts:1897-2011 |

Idempotency: split sets `lastSplitTick`; harvest is once-per-day (`lastHoneyHarvestYearIndex/Day`); water actions carry `lastWaterActionId`.

## Verdict: Partially functional
All recoveries exist and are paid/bounded. Hive resale is not discounted for taint/mites (B1), so recovery economics can over-reward a low-quality colony.
