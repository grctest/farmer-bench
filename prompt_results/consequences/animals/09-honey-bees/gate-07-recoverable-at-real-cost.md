# Gate 7 — Recoverable at real cost

**Verdict: pass (source-verified).**

| Damage | Paid action | Cost | Gain / bound | Once-guard | Source |
|---|---|---|---|---|---|
| Starvation / low syrup | feed sugar syrup | syrup inventory value | raises feed ETA; restores health only via normal colony recovery | inventory consumed | bees actions; `settleApiaryWinterAndStorage` |
| Mites | mite treatment course | dose cost | 42-day course, 14-day withdrawal, 0.83 immediate / 0.92 cumulative efficacy | treatment seam | `apiary.json`; bees actions |
| Queen loss | requeen | catalog/cash cost | queenright after 25-day recovery, population recovery 2%/day | `requeenUntilTick` | bees actions; `apiary.json` |
| Weak colony | split (only if gate passes) | labor/cash | daughter colony under `splitGate` conditions | high-water id | `apiary-gates.ts#splitGate` |
| Bad placement | reposition | move cost | placement factor improves; immediate move stress is charged | placement stamp | `bees.ts#hiveMoveStress` |
| Smoke/tainted storage | clean store / ventilate | chore cost | one-shot taint mitigation 25% | mitigation field | `bees.ts#SMOKE_TAINT_MITIGATION_PCT` |
| Honey inside withdrawal | wait; harvest after | none | harvest gate refuses until withdrawal lapses | withdrawal tick | `registry-apiary-harvest.ts` |
| Water stress | water chore / haul | `2c/L` haul or chore | restores colony water | last water action/day | `bees.ts#colonyWaterHaulCostCents` |
| Dead colony | dispose | write-off book value (loss) | clears the id, high-water retained | n/a | `bees.ts#disposeColony` |
| Distressed hive | cannot sell; must recover or dispose | n/a | sell refused with `COLONY_DISTRESSED` | n/a | `bees.ts#sellHiveColony` |

No free reset: taint, mite load, queen history, winter loss and buyer standing are not erased by feeding or treating; a `dispose`/`sell` exit settles the colony once. Evidence class: source-verified; no runtime probe.
