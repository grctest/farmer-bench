# Stage 4 — Queen failure

Queen failure is the most live part of the winter-survival lens. The `apiary.json` colony fields are read by the simulation and the requeening tool, a queenless colony loses population at the catalog weekly rate, and `manage_bees action:requeen` genuinely consumes a queen and restores the colony. The remaining gaps are timing and observability, not dead code.

## What works

- **Queen-failure roll is live.** On `completedClock.day === 1 && phase === 'morning'`, the apiary tick draws on the `apiary` stream at the per-colony `rngPhaseCoordinate(... 'queen_failure' ...)` coordinate and compares it with `rules.annual_queen_failure_probability` (0.175), setting `queenStatus = 'queenless'` (`src/farmbench/engine/bees.ts:662-681`; `catalog/data/apiary/apiary.json:24`). [[lat.md/livestock#Apiary]]
- **Queenless loss is live and calibrated to the catalog weekly rate.** `queenlessMortalityRate = 1 - (1 - rules.queenless_population_loss_per_week) ** (1/(7*4))` per tick (7.5%/week from `apiary.json:25`) and is passed as the colony mortality when `queenStatus === 'queenless'` (`bees.ts:682-683,755-758`). Over an un-requeened winter a colony can shed ~87% of its population.
- **No nectar while queenless.** The nectar term requires `queenStatus === 'queenright'` (`bees.ts:744-753`), so a queenless colony stops producing honey — a real economic consequence, not just a flag.
- **`manage_bees action:requeen` recovers the hive.** The handler routes through `manageBees` (`src/farmbench/tools/livestock/registry-livestock-bees.ts:67`) to `manageBeesRequeue` (`registry-livestock-bees-actions.ts:621-752`): it requires an active queenless colony and a real `requeening` product lot (4500¢/colony in `catalog/data/products/bee_supply.json:36-48`), consumes the lot, posts a balanced `veterinary`/`inventory` entry, sets `queenStatus:'recovering'`, and stores `requeenUntilTick = clock.ticks + rules.requeening_recovery_days * 4` (25 days from `apiary.json:26`, line `:702-703`) plus `queenPopulationRecoveryCap = rules.starting_population` (`:717-723`).
- **Recovery actually settles.** The tick flips `recovering → queenright` once `ticks >= requeenUntilTick` (`bees.ts:654-661`) and compounds `queen_population_recovery_rate_per_day` (0.02, `apiary.json:27`) up to the cap while queenright (`bees.ts:808-822`). `tests/unit/runner/apiary-tools.test.ts:318-389` verifies the requeening mutation; `invariants-livestock.ts:279-314` validates the queen fields.
- **The agent can see it.** Queen status and the requeen prompt are in `apiaryAlerts` (`bees.ts:560-567`), `ApiaryObservation` (`observe.ts:219,755`), and `get_apiary_quality` (`foundation.ts:418`). [[lat.md/tools#Observations]]

## What is broken or missing for an AI agent

- **One roll per year, on day 1.** The 17.5% failure is a single `uniform` draw at `day === 1` (`bees.ts:662-681`). A failure that would naturally occur later in the season is invisible, and a day-1 failure is the only failure a 365-day run can ever experience. There is no tool to inspect or influence the risk before the roll.
- **25-day recovery gap with no population regrowth.** Population recovery is gated on `queenStatus === 'queenright'` (`bees.ts:808-809`), but requeening sets `recovering` for 25 days (`registry-livestock-bees-actions.ts:702-703`). During those 25 days there is no nectar (`bees.ts:744-753`) *and* no 2%/day recovery, so the requeened colony only begins rebuilding on day 26. A failed queen found in late autumn cannot recover within the same season.
- **`queenReplacementCents` is unread.** The calibrated 4500¢ replacement band (`calibrated-livestock.ts:292`) has no production caller; the price actually paid comes from the catalog product, which happens to equal 4500¢ by coincidence, not by wiring. [[lat.md/livestock#Apiary]]
- **No "enablement" detail in the alert.** The queenless alert names `manage_bees action:requeen` (`bees.ts:564`) but not the required `inventoryLotId`, and the canonical opening has no bee-supply inventory (`scenario.ts:82-111`). The agent must independently discover `order_input product:'requeening'` and wait for next-morning delivery while the colony keeps losing 7.5%/week.
- **No spring-split planning hook from survivors.** `manage_bees action:split` requires population ≥ `starting_population` and a queenright parent (`registry-livestock-bees-actions.ts:754-819`); a requeened colony recovering from, say, 5,000 bees needs ~70 days of 2%/day compounding to reach 20,000, which may exceed the remaining season. The split tool exists but no observation reports split readiness.

## How to fix

- Roll queen failure on a per-week or per-window schedule (or keep day 1 but publish the risk before it), and add a `queenFailureRiskPct` field to `ApiaryObservation`.
- Apply the catalog `queen_population_recovery_rate_per_day` during `recovering` as well as `queenright`, and shorten `requeening_recovery_days` via the calibrated band only after an explicit decision; add a test that a requeened colony started on day 300 ends the year above its post-failure population.
- Extend the queenless alert with the exact `manage_bees` arguments and a `pendingInputs`-style hint naming `order_input product:'requeening'` when no queen lot is on hand ([[lat.md/tools#Observations]] already does this for `pendingInputs`).
- Wire `CALIBRATED_APIARY.queenReplacementCents` into either the product price or a price-band check so the calibrated value is load-bearing.

## Evidence

Source-verified: `bees.ts:654-681,682-683,744-753,755-758,808-822`; `registry-livestock-bees-actions.ts:621-752`; `registry-livestock-bees.ts:63-68`; `foundation.ts:418`; `observe.ts:219,755`; `apiary.json:24-27`; `bee_supply.json:36-48`; `calibrated-livestock.ts:292`; `tests/unit/runner/apiary-tools.test.ts:318-389`; `invariants-livestock.ts:279-314`. Runtime probe unavailable (environment EIO), see folder README.
