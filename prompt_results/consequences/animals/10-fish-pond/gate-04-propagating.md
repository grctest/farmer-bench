# Gate 4 - Propagating

Real paths must reach the field/structure, water sources, weather, work
orders, inventory lots, buyers and shared cash/labour.

## Trace tuple

| Field | Evidence |
|---|---|
| Public tool/action and schema | Pond verbs as in gate 1; shared-cash consequences run through every posting. |
| Registration and availability predicate | No pond tool is state-gated; the Night system is unconditional. |
| Handler | `buildFishPond`, `stockFishPond`, pond paid actions, `sellFish`, `harvestFishPond`. |
| Engine mutation | Pond state + `structures[]` + `ledger` + `inventory` + `notices`. |
| Scheduler/Night caller | `advanceAquacultureNight`; scheduler for the harvest order (dead-ended at activation). |
| Persisted state | See gate 2; plus `water.wells/rights` are read but never written by ponds. |
| Observation/alert | Per-pond `POND_*` notices; pond alerts (`observe-alerts.ts:1935-2015`); lot refusal alerts (2598-2620). |
| Recovery action | Paid pond actions; no water-source recovery specific to ponds. |
| Buyer/disposal gate | `sell_fish` + lien guard; alternate outlets fail closed on traceability. |
| Ledger/NAV settlement | Cash is shared; structure condition reaches NAV; fish lot reaches inventory NAV. |
| Exact source symbols | `pondWaterSupplyL` (458-497), `pondDroughtSeverity` (444-450), `pondDiseasePressure` (532-552), `advanceAquacultureNight` (849-1095), `pondStructureConditionCents` (`scoring.ts:470-478`), `droughtSeverityForState` (`water-rights.ts:393-402`), `weatherForStateRead` (`weather.ts:2125`). |
| Evidence class | source-verified. |

## Live propagation

- **Pond -> structure -> NAV.** Each stocked Night wears the matching
  `structures[]` row (`animal-enterprises.ts:987-1015`); NAV prices the
  full-condition basis plus one condition write-down
  (`scoring.ts:431-478, 790-796, 914-942`), and forced liquidation applies the
  `structures: 0.5` haircut (`scoring.ts:1054-1080`).
- **Pond -> pond (water).** All stocked ponds share one daily supply:
  `totalPondDemandL` is summed and `waterAllocationFactor` is applied to each
  pond (853-868); a curtailed source shortens every pond, not one.
- **Pond -> pond (disease).** `pondDiseasePressure` adds 5 points per other
  stocked pond at or above the 50% alert (545-551), recomputed each Night
  unless treated that day (962-972). An outbreak on one pond raises pressure
  on the others.
- **Pond -> shared cash/credit.** Care, aeration, treatment, repair and the
  Night disposal posting all debit `cash`; a pond loss draws the same cash the
  rest of the farm uses, and the bankruptcy gate reads cash/NAV.
- **Pond -> field lock.** The pond field is excluded from crop development
  (`agronomy.ts:1295-1299`), and planting, perennial, protected-cultivation and
  intercrop setup refuse it (`registry-work-order-planting.ts:689-700`,
  `perennial-blocks.ts:425`, `protected-cultivation.ts:221`,
  `intercropping.ts:166`).
- **Pond -> inventory -> sale.** Only at harvest (engine-only today); the lot
  is consumed solely by `sellFish`.

## Broken or absent propagation

- **Water source is not shared with the rest of the farm.** `pondWaterSupplyL`
  computes a private supply from `state.water` but never writes
  `rights[].usedMl` or any well allocation; irrigation's own budget
  (`water-rights.ts#wellCapacityMm`, `droughtSeverityForState`) never sees pond
  demand, and pond curtailment never reaches other water users. The two
  drought notions differ: ponds derive severity from raw weather
  (`pondDroughtSeverity`, 444-450) while agronomy uses the event-backed
  `droughtSeverityForState` (`water-rights.ts:393-402`).
- **Pond weather is not regime-aware.** The Night uses `dailyWeather(seed, day)`
  (445, 850-851) rather than the single regime-aware resolver
  `weatherForStateRead` (`weather.ts:2125`).
- **No fire/spill propagation.** No pond-fire handler exists, and
  `fishSpillContainmentQuote` (`species-husbandry.ts:1451-1469`) has no caller.
- **No buyer propagation.** There is no fish buyer channel; `buyerChannelGate`
  is honey-only.
- **Harvest order cannot propagate into the scheduler** (FB-FISH-01).

## Gate verdict

**Partially functional.** Internal pond-to-pond water/disease spread,
structure-to-NAV wear and shared cash are real; the water-source, weather,
fire/spill and buyer couplings required by this gate are absent or private.
Recorded as FB-FISH-04 and FB-FISH-12.
