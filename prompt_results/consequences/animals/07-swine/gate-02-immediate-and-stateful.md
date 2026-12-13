# Gate 2 — Immediate and stateful

**Verdict: pass (source-verified).** Each trigger changes persisted `HerdState` or a
persisted pen/facility seam before any downstream read.

| Trigger | First material mutation | Exact source symbol | Persistence site |
|---|---|---|---|
| Buy above sow cap | `sowHead` clamped to `MAX_SOW_HEAD` 8; head capped 100 | `registry-livestock-sales.ts`:1982, :2211 | `HerdState.sowHead/head` |
| Overstock | head above `HERD_HOUSING_CAPS.swine = 100` is refused by housing/buy cap; at cap the density ratio is 1 | `livestock-constants.ts#HERD_HOUSING_CAPS`; `housing.ts#checkHousingCapacity` | herd head |
| Ration gap | `feedLot.components` persisted; `evaluateRation` folds missing lines into gain/yield multipliers on the Night tick | `livestock-ration.ts#evaluateRation`; `livestock-husbandry.ts#herdDiscipline` | `feedLot`, `feedQuality` |
| Abrupt ration switch | `lastRationChange*` stamped; acidosis health penalty while settling | `livestock-ration.ts#rationSwitchPenalty`; `livestock-husbandry.ts#herdDiscipline` | `feedLot.lastRationChange*` |
| Crowded bunk | `bunkCmPerHead` persisted; intake discount applied | `livestock-ration.ts#assessBunkSpace` | `feedLot.bunkCmPerHead` |
| Withhold feed/water | reserve drawdown, `healthPct` down `2.5` when starved, condition drift, mortality debt | `updateLivestock` (`livestock.ts`:198-355); `settleMortality` | reserves, health, condition, `tickMortalityDebt` |
| Sow neglect / cold-wet piglets | head loss (crushing/chilling) and health penalty in the discipline result | `livestock-husbandry.ts#herdDiscipline`; `assessColdWetNewborn`, `assessCreepZone` | head, health, `newbornHead` |
| Disease hit | `disease = { pathogen, severity, daysRemaining, quarantined }` | `livestock-disease.ts#advanceHerdDisease` | `HerdState.disease` |
| Manure accrual | `manureKg += head × 1.5 / 4` per tick; storage kg when moved | `livestock-tick.ts`; `manure-storage.ts` | `HerdState.manureKg`, storage |
| Night swine manure handling | labor debit / cash credit `1c × head` | `livestock-tick.ts`:1672-1697; `MANURE_HANDLING_CENTS_PER_HEAD_DAY` | ledger |
| Sale/cull | head, book value, movement | `removeHeadAndValue`; `appendHerdMovement` | herd + movement |

No trigger was found that mutates only a notice. Evidence class: source-verified; no
runtime probe.
