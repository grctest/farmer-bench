# Gate 2 - Immediate and stateful

The first material effect must change persisted `FishPondState`, fish counts, ration,
water stamps, notices, inventory or liability.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | `stock_fish_pond`, `manage_fish_pond`, `harvest_fish_pond`, `sell_fish` |
| Registration/availability predicate | Pond exists; stocked for care/harvest; fish lot for sale |
| Handler | `stockFishPond`, `careForFishPond`, `aerateFishPond`, `treatFishPond`, `repairFishPond`, `harvestFishPond`, `sellFish` |
| Engine mutation | Stocking writes `fingerlings`, `stockedYearIndex/Day`, `growthDays 0`, `healthPct 100`, `survivalPct 100`, `ration 'plan'`; care writes `healthPct +10`, `lastCare*`, `ration`; Night writes `fingerlings`, `healthPct`, `survivalPct`, `growthDays`, `oxygenPct`, `diseasePressurePct`, `waterDeliveredLToday`, `waterShortagePct`, `conditionPct` |
| Scheduler/Night caller | `advanceAquacultureNight` |
| Persisted state | `extendedSystems.aquaculture.ponds[]`, inventory fish lot, ledger |
| Observation/alert | `POND_CARE` notice, `POND_MORTALITY`, `POND_OXYGEN_ALERT`, `POND_DISEASE_ALERT` |
| Recovery action | Care, aeration, treatment, repair |
| Buyer/disposal gate | Not yet - this gate ends at the persisted mutation |
| Ledger/NAV settlement | Stocking debits `livestock` and credits `cash`; care debits `feed`; aeration `fuel`; treatment `veterinary`; mortality posts `losses`/`cash` |
| Exact source symbol | `animal-enterprises.ts#stockFishPond` (:1202-1281), `#advanceAquacultureNight` (:807-1095) |
| Evidence class | source-verified |

## Assessment

**Pass.** Every trigger writes persisted pond state and a real ledger leg. The
Night mortality writes integer deaths back into `fingerlings` and posts disposal
cents, and the oxygen/disease/water stamps persist on the pond.
