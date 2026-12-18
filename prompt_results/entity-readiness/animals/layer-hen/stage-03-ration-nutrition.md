# Stage 3 - Ration and nutrition: good and bad

Verdict: **Partially functional.** The layer ration card, the cattle-grain substitute penalty,
the abrupt-switch acidosis window and starvation effects are real in the tick, but the
seasonal layer feed index is dead and the published ration is only enforced once a feed-lot
seam is recorded.

## Evidence matrix

| # | Claim | Evidence class | Source | Result |
|---|---|---|---|---|
| 3.1 | `SPECIES_RATIONS.layer` requires `layer-ration`, substitute `cattle-grain` | source-verified | `engine/livestock-ration.ts:52-57` | Confirmed |
| 3.2 | A correct ration scores complete (multiplier 1) | source-verified | `livestock-ration.ts:282-293` (`missing.length === 0`) | Confirmed |
| 3.3 | A cattle-grain-only layer ration is substitute-only at 0.7 | source-verified | `livestock-ration.ts:284-292` (`substituteOnly` -> 0.7) | Confirmed |
| 3.4 | The completeness multiplier reaches the live tick | source-verified | `livestock-husbandry.ts:280-315` (`herdDiscipline`), called `livestock-tick.ts:855-866` | Confirmed |
| 3.5 | An abrupt ration switch is charged, not free | source-verified | `livestock-ration.ts:437-456` `rationSwitchPenalty` (0.6 health/day for 7 days); applied `livestock-husbandry.ts:355-370` | Confirmed |
| 3.6 | Feed demand is 0.11 kg/head/day divided over four phases | source-verified | `animals.json:13`; `livestock-tick.ts:1341-1342` (`/4`) | Confirmed |
| 3.7 | Water demand is 0.25 L/head/day with drought multiplier | source-verified | `animals.json:14`; `livestock-tick-helpers.ts:354-368`; `livestock-reserves.ts` `LIVESTOCK_DROUGHT_WATER_NEED_MULTIPLIER` | Confirmed |
| 3.8 | Feed/water sufficiency scales egg output once by the lower value | source-verified | `livestock.ts:267,315-318` `productionSufficiency = min(feed, water)` | Confirmed |
| 3.9 | Starvation loses condition and lives, not just a label | source-verified | `livestock.ts:270-314` (`shortfallMortalityRate`, `conditionDrift`); `livestock-reserves.ts` `dailyMortality` | Confirmed |
| 3.10 | Seasonal `layerFeedIndex` affects live feed cost | source-verified | `livestock-ration.ts:1232-1241`; only caller is `grazing.ts:974` inside `runHousingPairFixture` (`grazing.ts:937`), which has no live caller | **Medium finding LH-F2** |
| 3.11 | The ration card is enforced for a herd with no recorded feed-lot seam | source-verified | `livestock-husbandry.ts:279-280` gates all ration logic on `herd.feedLot?.components`; the unmanaged branch returns early (`249-270`) | Partial - documented legacy path, LH-F14 note |
| 3.12 | A forbidden component is priced (e.g. cattle mineral to sheep) | source-verified | `livestock-ration.ts:218-239` | Confirmed (not a layer issue; layer has no forbidden list) |
| 3.13 | Heat intake loss is applied to layers even with no care ledger | source-verified | `livestock-tick.ts:867-873` `baselineHeatFactor` via `heatIntakeFactor` | Confirmed |
| 3.14 | Bunk space limits intake | source-verified | `livestock-ration.ts` `assessBunkSpace`; used by the feed handler (`registry-livestock.ts` feed path) | Confirmed helper; handler wiring not re-probed |

## Trace

- **Public tool/action and schema** - `manage_livestock action=feed` with `components`,
  `rationId`, `inventoryLotId`, `quantityKg`, `bunkCmPerHead`, `transitionDays`, `moldRisk`
  (`tools/livestock/livestock.ts:97`). `manage_water` for watering.
- **Registration/availability** - `manage_livestock` entry order 81, domain `livestock`,
  phase `M/A/E`, `available: state.livestock.length > 0`, `prerequisite: 'livestock'`
  (`livestock.ts:88-101`). One registration.
- **Handler** - the `feed` action in `registry-livestock.ts` (dispatched at
  `registry-livestock.ts:3602`/`3621` region) draws the ration lot, charges feed value,
  writes `herd.feedLot.components`, `phase`, `lastRationChange*`, and the reserve.
- **Engine mutation** - `herdDiscipline` (`livestock-husbandry.ts:190-...`) folds ration
  completeness, switch penalty, heat and parasite penalties into
  `gainMultiplier`/`yieldMultiplier`/`healthPenalty`; `herdSufficiency`
  (`livestock-tick-helpers.ts:259-384`) derives feed/water sufficiency; `updateLivestock`
  (`livestock.ts:186-342`) consumes the reserve and scales production.
- **Scheduler/Night caller** - the daily livestock tick (`createLivestockSystem`,
  `livestock.ts:394`) runs every phase; `mixedStarving...` no separate Night ration pass.
- **Persisted state and invariants** - `HerdState.feedReserveKg`, `feedReserveValueCents`,
  `waterReserveL`, `feedLot`, `feedQuality`, `waterQuality`; `assertLivestock` checks the
  reserve values (`invariants-livestock.ts:536-545`).
- **Observation/alert** - `get_herd_status` ration block, reserve days, `CARE_OVERDUE`,
  `WATER_AVAILABILITY_LOW`, `STOCK_WATER_FROZEN`, `RATION_INCOMPLETE` (`NOTICE-RATION-*`).
- **Ledger/NAV settlement** - feed consumed posts `feed` debit / `inventory` credit
  (`livestock-tick.ts:679-701`); feed inventory is a NAV asset.
- **Exact source symbols** - `SPECIES_RATIONS`, `evaluateRation`, `rationSwitchPenalty`,
  `heatIntakeFactor`, `herdSufficiency`, `advanceHerdForTick`, `updateLivestock`,
  `layerFeedIndex`.
- **Evidence class** - source-verified. No runtime probe.
