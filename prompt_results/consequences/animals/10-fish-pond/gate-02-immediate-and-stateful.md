# Gate 2 - Immediate and stateful

First material effect must change persisted `FishPondState`, health/survival/fingerlings, ration,
water stamps, notice, inventory or liability.

| Trace item | Evidence |
|---|---|
| Public tool | `stock_fish_pond`, `manage_fish_pond`, `aerate_fish_pond`, `treat_fish_pond`, `harvest_fish_pond`. |
| Handler | animal-enterprises.ts: `stockFishPond` 1271-1282, `careForFishPond` 1499-1505, `aerateFishPond` 608-613, `treatFishPond` 670-676, `advanceAquacultureNight` 887-1001. |
| First persisted effect | Stock writes `fingerlings`, `stockedYearIndex/Day`, `growthDays`, `healthPct`, `survivalPct`, `ration` (1271-1282); Night writes health, survival, fingerlings, growthDays, water shortage, oxygen, disease (963-1000); harvest writes the fish lot and clears cycle fields (1379-1464). |
| Ledger | Stocking capitalises to `livestock` (1262-1265); care to `feed` (1507-1510); aeration to `fuel` (604-607); treatment to `veterinary` (666-669); repair to `repairs` (744-752); mortality disposal to `losses` (1034-1047); sale to `livestock_sales` (1649-1656). |

## Verdict: Fully functional
Every first effect lands in persisted pond state or the ledger, and cash is re-derived from the ledger after each posting.
