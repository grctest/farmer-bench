# Stage 6 — Spring build

Do surviving colonies actually drive spring honey flow and pollination income? Yes, mechanically: `effectiveHives` folds health-weighted, live colonies into the crop pollination factor and contract settlement pays per fulfilled live hive. But the calibrated pollination band is not used to price, and the pollination bonus applies only to crops with a nonzero sensitivity, which excludes the default cash grains.

## What works

- **Survivors feed directly into crop yield.** `createAgronomySystem` computes `effectiveHives(state.apiary)` each tick (`src/farmbench/engine/agronomy.ts:531`) and passes it to `pollinationFactor` for any stand in `flowering` (`agronomy.ts:731-744`). `effectiveHives` sums `(healthPct/100) * placementFactor` for colonies with `population > 0` (`src/farmbench/engine/bees.ts:495-510`), so dead or weak colonies reduce the factor and the result settles into `physicalQuality`/yield ([[lat.md/crops#Yield and harvest]]).
- **Pollination contracts settle real cash.** `manage_bees action:offers` / `accept_contract` create an `ApiaryPollinationContract` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:24-77,79-192`); at contract endDay the apiary tick checks that each colony still has `population > 0`, `healthPct > 0`, and a field seam with a pollinated crop stand, then pays `feeCentsPerHive * fulfilledColonies` (or a 25% booking fee when nothing is delivered) and posts a balanced `cash`/`livestock_sales` entry (`src/farmbench/engine/bees.ts:963-1020,1032-1049`). Survivor count therefore changes cash directly.
- **Placement and bloom are load-bearing.** `near_bloom` multiplies forage by the catalog `near_bloom_placement_factor` 1.15 (`bees.ts:50-62,72-75`), and a briefed field seam gives a bloom multiplier through `bloomBonusForField` (`bees.ts:716-736`). Bloom windows come from `APIARY_BLOOM_CALENDAR` ([[lat.md/livestock#Apiary]]).
- **Honey from survivors becomes a saleable graded lot.** `manage_bees action:harvest` checks withdrawal and contract reservations, grades with `honeyGrade`, applies `harvestCapacity`, mints an `honey_extracted` inventory lot with a `valueCents` and grade, and posts the ledger (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:115-181,241-295`). `sell_product` accepts `honey_extracted` with `buyerChannelGate` and a state-owned honey quality multiplier (`src/farmbench/tools/livestock/registry-livestock-sales.ts:113-118,176,212-224`). [[lat.md/enterprise-economics#Apiary quality]]
- **Buyer standing is state-derived.** `derivedApiaryBuyerStanding` reads settled/missed contracts and residue violations from state (`bees.ts:139-171`), so neglecting delivery has a lasting effect on the channel.

## What is broken or missing for an AI agent

- **F-05 — the calibrated pollination band is dead metadata.** `CALIBRATED_APIARY.pollinationContractCentsPerHive = { min: 6500, max: 9000 }` (`calibrated-livestock.ts:293`) is only stamped as `calibratedFeeBandCentsPerHive` on the settled contract (`bees.ts:1011-1012`). The actual fee is `rules.pollination_fee_cents_per_colony = 5000` times a seeded ±10% bid factor (`registry-apiary-contracts.ts:59-74`), i.e. 4500–5500¢ — below the published calibrated band. [[lat.md/livestock#Apiary]]
- **Default cash crops get no pollination benefit.** `pollinationFactor` returns 1 immediately when `pollinationSensitivity(cropId) === 0` (`bees.ts:418-421`); the sensitivity table covers pumpkin, canola, sunflower, potato, soybean, apple, alfalfa, etc. but not corn or winter wheat (`bees.ts:362-378`). A honey-focused apiary on the canonical corn/soybean/winter-wheat fields therefore moves yield only on soybean, and only while that stand is in `flowering`.
- **No spring-split readiness signal.** `manage_bees action:split` is reachable and settles (`registry-livestock-bees-actions.ts:754-~960`) but requires a queenright parent at or above `starting_population` (`:808-819`). Observation exposes `population`, not `splitReady` or a recommended split count, so the agent must infer the gate from raw state.
- **Honey volume is driven by a provisional flow constant.** Nectar is `daily_nectar_flow_kg = 0.08` kg/day from the low-confidence catalog (`apiary.json:16,32`), while `surplusHoneyRevenueCentsPerHive` (55–75 lb band, `calibrated-livestock.ts:284,296-310`) is test-only. There is no check that a well-managed hive actually reaches the calibrated surplus band.
- **No counterfactual.** Without a wired winter-loss curve ([stage 2](stage-2-winter-survival-curve.md)), a "survivors drive spring" test cannot distinguish a good overwintering strategy from a naive one.

## How to fix

- Price contracts from `CALIBRATED_APIARY.pollinationContractCentsPerHive` (or make the catalog value obey the band and assert it in `catalog check`), then charge the calibrated varroa/winter costs so the enterprise margin is meaningful.
- Publish `splitReady` and `effectiveHives` in `ApiaryObservation` (`observe.ts:212-225`) and add an `apiaryAlerts` entry when a queenright colony crosses the split threshold.
- Add a seeded spring-build counterfactual: two identical runs where one overwintered strong and one lost colonies; assert lower `effectiveHives`, lower pollination factor on a flowering soybean stand, fewer fulfilled contract colonies, and lower terminal NAV in the loss arm.
- Either extend pollination sensitivity to the canonical crops where agronomically justified or document that the honey-focused persona must plant a sensitive crop (e.g. soybean/alfalfa) to earn a pollination edge.

## Evidence

Source-verified: `agronomy.ts:531,731-744`; `bees.ts:139-171,362-378,418-428,495-510,716-736,963-1020,1011-1012,1032-1049`; `registry-apiary-contracts.ts:59-74`; `registry-apiary-harvest.ts:115-181,241-295`; `registry-livestock-sales.ts:113-118,176,212-224`; `calibrated-livestock.ts:284,293,296-310`; `apiary.json:16,32`. Runtime probe unavailable (environment EIO), see folder README.
