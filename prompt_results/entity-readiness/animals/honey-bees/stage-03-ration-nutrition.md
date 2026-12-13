# Stage 3 - Ration and nutrition

## Verdict

**Fully functional** mechanically: feeding moves real inventory into a persisted reserve, winter consumes it, shortfall damages colonies, and a mown flower strip reaches colony health and winter loss. The wildflower-calendar leg of forage is miscalibrated (HB-01, stage 4).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=feed` accepts `inventoryLotId` and `quantityKg`; `action=water` accepts `quantityL` | `manageBeesFeed`, `manageBeesWater` | source-verified |
| Reachable | Feeding needs a live colony and a `sugar-syrup` lot (kg); the catalog product is `bee_supply`. Water needs cash for the haul | `src/farmbench/catalog/data/products/bee_supply.json`, `manageBeesFeed` | source-verified |
| Executed | Feed deducts the lot quantity and value, adds `syrupReserveKg`/`syrupReserveValueCents`, raises hive `valueCents`, resets `forageDearthTicks`, and posts `apiary` debit / `inventory` credit | `manageBeesFeed` | source-verified |
| Effective - winter ration | Outside nectar days 60-240 each colony consumes `rationKg = 15 kg / winterPhaseCount` per tick from honey first, then syrup; the consumed syrup value is posted as `feed` expense | `src/farmbench/engine/bees.ts#createApiarySystem`, `src/farmbench/engine/bees.ts#winterFeedRationKg` | source-verified |
| Effective - starvation | When feed ETA is 0 outside the nectar season, up to 28 ticks of 0.25 health plus 0.2% population loss; autumn (day 365) and spring (day 60) shortfall settles `health -= shortfallFraction*100` and `population *= 1-shortfallFraction` | `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage`, `src/farmbench/engine/bees.ts#WINTER_STARVATION_GRACE_TICKS` | source-verified |
| Effective - mown strip | A forage cut inside `FORAGE_CUT_NECTAR_WINDOW_DAYS` (45) forces `bloomBonusForField` to the dearth floor and `blooming=false`; sustained dearth raises `forageDearthTicks`, which past 28 ticks debits health and population and feeds `deriveWinterRisk` and the winter-loss fraction | `src/farmbench/engine/apiary-quality.ts#bloomBonusForField`, `createApiarySystem`, `src/farmbench/engine/calibrated-livestock.ts#winterLossFraction` | source-verified |
| Observable | Feed ETA `beeFeedTicksRemaining` is persisted and alerted under 56 ticks; dearth alert names `manage_bees action=feed`; winter risk band is published | `apiaryAlerts`, `src/farmbench/engine/bees.ts#deriveWinterRisk` | source-verified |
| Settled/durable | Syrup reserve, value, deficit, starvation ticks and feed ETA survive ticks in `state.apiary`; invariants reject negative reserve/deficit | `src/farmbench/engine/state/invariants-livestock.ts` | source-verified |

## Trace

Feed is an inventory transfer, not a mint: the lot loses exactly the kg and value the reserve gains, and the reserve is later consumed by the winter ration and expensed to `apiary`. The 15 kg target is the catalog `winter_feed_target_kg`, read through `winterFeedRationKg` in the tick, the feed tool and the feed ETA. A strip mown inside 45 days does not merely warn: it removes the bloom multiplier, pushes the colony into dearth, and (if the deficit remains at winter settlement) increases the per-colony winter-loss roll.

A colony that is never fed relies on stored honey; because population only declines between requeen events (see stage 6), a colony's honey production shrinks with it while the winter ration stays fixed at 15 kg.

## Findings

None specific to this stage. HB-01 (stage 4) affects the fallback multiplier applied alongside field bloom.
