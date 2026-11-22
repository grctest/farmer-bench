# Findings and fixes — winter-colony-survival farmer

Severity-ranked findings from a source-verified audit of the overwintering operational loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`. The intended fixed-seed dispatcher/driver probe could not run because this environment injects `EIO reading ...` failures on many `src/**` files for every available bun binary; no live model provider was used. Profit findings rest on the committed `docs/reference/scripted-year-baseline.json`. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `apiaryWinterSurvivors` / `CALIBRATED_APIARY.winterLossPct` are dead code: no calibrated winter loss ever changes colony counts. | 2, 6, 7 |
| F-02 | **Critical** | Day-60 ration penalty settles only the Jan–Feb window; the Sep–Dec deficit is never applied in 365 days, and losses are capped/non-lethal. | 3 |
| F-03 | High | `beeFeedTicksRemaining` is an ETA readout, not a starvation driver; no mechanic keys on the countdown. | 1, 3 |
| F-04 | High | Mite growth is multiplied by `(1 - healthPct/100)` while health rises +1/tick to 100, so Varroa never reaches a damaging threshold and cannot compound winter loss. | 5 |
| F-05 | Medium-High | Production uses low-confidence catalog constants, not calibrated bands: 15 kg winter ration vs 60 lb, 4500–5500¢ pollination fee vs 6500–9000¢ band; calibrated fields are metadata/test-only. | 2, 3, 6 |
| F-06 | Medium | Queen failure is a single day-1 roll; requeening's 25-day `recovering` window grants neither nectar nor population regrowth. | 4 |
| F-07 | Medium-High | No winter-risk / reserve-kg / enabling-argument observation; `get_bee_treatment_guard` is a pure caller-input echo, not a state read. | 1, 5 |
| F-08 | **Critical** | No fixed seed is profitable; the reference year has no apiary and the only apiary driver is inspect-only, so survival cannot be shown to pay. | 7 |
| F-09 | Medium | Doc/source drift: [[lat.md/livestock#Apiary]] and [[lat.md/nutrient-herd-detail#Reserves and mortality]] describe live winter-loss/reserve mechanics that are test-only or herd-only; runtime probes blocked by injected EIO. | all |
| F-10 | Info (works) | Apiary tick wiring, orientation reads, establish/feed/treat/requeen/settlement, input purchase path, schema aliases, pollination/honey cash paths, 1460-tick clock, dual-basis scoring. | all |

---

## F-01 — Critical — calibrated winter-loss curve is dead code

- **Evidence:** `apiaryWinterSurvivors` (`src/farmbench/engine/calibrated-livestock.ts:312-320`) and `CALIBRATED_APIARY.winterLossPct` (`:291`) are read only by each other and by the re-export in `src/farmbench/engine/bees.ts:3-8`. A source-wide caller trace found no consumer in `bees.ts#createApiarySystem` (`:595-1113`), `engine/systems.ts`, `engine/facade.ts`, `runner/dispatcher.ts`, any tool, or any driver. Their only other reference is `tests/unit/engine/calibrated-livestock.test.ts:7,127-139` (`apiaryWinterSurvivors(100) === 70`). Meanwhile `createApiarySystem` applies a single flat `rules.daily_mortality_rate / 4` year-round (`bees.ts:755-758`, rate 0.0005/day in `catalog/data/apiary/apiary.json:18`, ≈17%/yr), with no winter-specific term. [[lat.md/livestock#Apiary]] presents the curve as live.
- **Effect:** no tool choice can produce the calibrated 25–35% overwinter loss; whole colonies are never removed by winter; "survivors" are just the colonies that happened to avoid generic attrition.
- **Fix:** in `createApiarySystem`, add a once-per-year winter settlement on the last winter tick before `rules.nectar_season_start_day` (reuse the day-60 night gate at `bees.ts:887-907` if convenient). Draw per-colony removal on the isolated `apiary` stream and apply `apiaryWinterSurvivors` / `CALIBRATED_APIARY.winterLossPct` (modulated by feed deficit, mite load, queen status), removing whole `state.apiary` entries and their `apiarySeams` deterministically. Persist `winterLossApplied` and `springSurvivors` on `ApiaryState` (`bees.ts:71-97`) and echo them in `ApiaryObservation` (`observe.ts:212-225`) and `get_apiary_quality` (`foundation.ts:382-427`). Add a 365-tick seed-1 test asserting at least one colony disappears and that a prepared apiary beats an unprepared one on survivors. Avoid double-counting the generic daily mortality.

## F-02 — Critical — ration penalty covers only half of winter and cannot kill

- **Evidence:** `catalog/data/apiary/apiary.json:14-15` sets nectar season days 60–240; `createApiarySystem` consumes winter rations when `!inNectarSeason` (`bees.ts:625-627,861-885`) but assesses `winterFeedDeficitKg` only when `day === rules.nectar_season_start_day && phase === 'night'` (`bees.ts:887-907`). Days 241–365 accumulate ~10.2 kg of the 15 kg target and are never charged within a 365-day run (the next charge is day 60 of year 1). The penalty itself is `health -= shortfallKg` and `population *= (1 - 0.25 * shortfallKg / target)`, capped at 15 health points and 25% population (`bees.ts:895-905`). `winterFeedDeficitKg` is validated by `invariants-livestock.ts:296-297`.
- **Effect:** roughly 68% of the winter feed contract is unenforced; starvation never kills a colony and cannot explain spring colony loss.
- **Fix:** assess the Sep–Dec deficit on the last winter tick of the same year (e.g. day 365 night) and reset `winterFeedDeficitKg` per winter window; keep a spring reconciliation at day 60 only for the Jan–Feb window. Remove the 25%/15-point caps or make them scale to colony death at extreme shortfall. Add a seeded two-window test asserting both windows reduce population and that a fully fed colony loses no winter population.

## F-03 — High — feed-tick countdown is diagnostic only

- **Evidence:** `beeFeedTicksRemaining` (`src/farmbench/engine/operational-rule-helpers.ts:77-92`) returns `floor(reserveKg / dailyFeedKg)`. Production callers are `createApiarySystem` (`bees.ts:909-933`) and `manageBeesFeed` (`registry-livestock-bees-actions.ts:293-314`); every consumer is a display/alert (`bees.ts:568-577`; `foundation.ts:419`; `observe.ts:756`), never a loss gate. The real loss gate is the separate `winterFeedDeficitKg` accumulator (`bees.ts:860-907`).
- **Effect:** an agent can watch `feedEtaTicks` reach 0 with no mechanistic consequence; the "feed ticks remaining" signal is a notice, not starvation.
- **Fix:** when the countdown reaches 0 inside winter, apply a bounded per-tick starvation mortality/health debit and persist the event; have both callers use one shared helper so tick and tool cannot diverge. Keep `winterFeedDeficitKg` as the unsupplied-kilogram ledger. Test that a 0-tick colony weakens within 7 days and that feeding restores the countdown without a loss.

## F-04 — High — Varroa carryover is inert

- **Evidence:** `updateColony` grows mites by `miteLevel + miteGrowth * (1 - healthPct/100)` (`bees.ts:197-200`) where `miteGrowth = daily_mite_growth/4 = 0.00025`/tick (`apiary.json:17`, `bees.ts:754`), while the same function adds **+1 health per tick** for a mite-light colony (`bees.ts:201-206`). Starting health 80 → 100 in ~20 ticks (~5 days), after which mite growth is exactly zero. Starting mites 0.10 (`apiary.json:13`), alert threshold 0.4 (`bees.ts:552-558`), health-debit threshold 0.5 (`bees.ts:204-205`) — none reachable. `CALIBRATED_APIARY.varroaTreatmentCentsPerHive` / `varroaEfficacyPct` (`calibrated-livestock.ts:288-289`) have no production reader; the functional values come from the low-confidence catalog (`apiary.json:22-23,32`).
- **Effect:** treating or ignoring mites cannot change health, honey, winter survival, or NAV; the persona's pre-winter Varroa management has no edge.
- **Fix:** make mite growth seasonally scaled and not vanish at full health (e.g. apply `daily_mite_growth` directly with a winter-carry multiplier, or slow it only below a health floor); cap health with realistic daily increments instead of +1/tick. Rewrite the mite alert to fire on a trajectory toward the 0.5 threshold and include `enablingTool`/`order_input product:'mite-treatment'` guidance. Add a seed-1 test that an untreated hive crosses 0.4 mites by day 200 and that treatment keeps it below the health-debit gate. [[lat.md/livestock#Apiary]]

## F-05 — Medium-High — calibrated bands unread; low-confidence catalog is authoritative

- **Evidence:** live values come from `catalog/data/apiary/apiary.json:7-31` with `"provenance": {"source":"estimate","confidence":"low"}` (`:32`). `winter_feed_target_kg = 15` kg (`:19`) vs `CALIBRATED_APIARY.winterReserveLbPerHive = 60` lb ≈27 kg (`calibrated-livestock.ts:285`); `pollination_fee_cents_per_colony = 5000` (`apiary.json:9`) times a ±10% bid (`registry-apiary-contracts.ts:59-74`) vs `CALIBRATED_APIARY.pollinationContractCentsPerHive = 6500–9000` (`calibrated-livestock.ts:293`); `queenReplacementCents = 4500` (`:292`) and `surplusHoneyRevenueCentsPerHive` (`:296-310`) are test-only. The only production read of `CALIBRATED_APIARY` is writing `calibratedFeeBandCentsPerHive` as metadata on a settled contract (`bees.ts:1011-1012`).
- **Effect:** the documented "calibrated apiary economics" are decorative; the strategy optimizes against provisional numbers that disagree with the published bands.
- **Fix:** make each band load-bearing: price contracts from `pollinationContractCentsPerHive`, charge treatment from `varroaTreatmentCentsPerHive`, derive the winter ration from `winterReserveLbPerHive`, and check queen price against `queenReplacementCents`. Where catalog values intentionally differ, register the deviation in `PROVISIONAL_REGISTER` / `SOURCE_REGISTER` ([[lat.md/catalog-domains#Registers and realism data]]) and add a catalog-check assertion.

## F-06 — Medium — queen failure timing and recovery gap

- **Evidence:** the 17.5% failure is a single day-1 morning draw (`bees.ts:662-681`, `apiary.json:24`); queenless loss is 7.5%/week (`:25`, `bees.ts:682-683`); `manageBeesRequeue` (`registry-livestock-bees-actions.ts:621-752`) sets `recovering` until `clock.ticks + requeening_recovery_days*4` (`:702-703`, 25 days from `apiary.json:26`) with a `starting_population` cap (`:717-723`); the tick flips to queenright at `bees.ts:654-661` but only applies 2%/day population regrowth when already queenright (`:808-809`). Nectar likewise requires queenright (`:744-753`).
- **Effect:** a requeened hive contributes nothing for at least 25 days and rebuilds slowly afterward; a late-season failure cannot be recovered in the same year; mid-year queen failures never occur.
- **Fix:** apply the 2%/day recovery during `recovering` too; roll failure across a few seasonal checkpoints rather than only day 1; publish `queenFailureRiskPct` and a split-readiness flag in `ApiaryObservation`; add exact `manage_bees` arguments and an `order_input product:'requeening'` hint to the queenless alert (`bees.ts:560-567`). Test a day-300 requeen ends above post-failure population. [[lat.md/tool-plumbing#Bees and apiary]]

## F-07 — Medium-High — observation and guard gaps

- **Evidence:** `ApiaryObservation` (`observe.ts:212-225`) has `feedEtaTicks` but no `syrupReserveKg`, `winterFeedDeficitKg`, winter-risk, survivor forecast, or `splitReady`; `apiaryQuality()` (`foundation.ts:382-427`) likewise omits reserve kg. `apiaryAlerts` (`bees.ts:513-592`) warns on feed ETA but does not name the inventory lot or quantity. `get_bee_treatment_guard` (`tools/livestock/bees.ts:7-23`) returns `condemns` from a caller-supplied `supersOn` boolean and never reads `state.apiary`.
- **Effect:** even correct tool availability does not give the agent the information needed to decide *how much* to feed or whether supers are on; `[[lat.md/tools#Observations]]` promises enabling detail that is absent.
- **Fix:** extend the apiary observation/quality read and alerts as in F-01/F-06; convert `get_bee_treatment_guard` to a state read keyed by `colonyId` returning real honey, mite, withdrawal, and condemns state. Keep the pure helper for `dry_run` previews.

## F-08 — Critical — no profitable seed and no strategy scenario

- **Evidence:** `docs/reference/scripted-year-baseline.json` seeds 1/2/3 `profitCents` −5,634,594 / −5,100,325 / −4,928,778, all `profitable:false`, one harvested lot; `scripts/check-reference-year.ts` does not enforce a profitability floor ([[lat.md/validity-evidence#Baselines]]). The scripted driver has no apiary calls; opening state has `apiary: []` (`scenario.ts:429`); `apiary_season_loop` only calls `manage_bees {action:'inspect'}` (`lifecycle-drivers.ts:605-612`).
- **Effect:** there is no evidence that any fixed-seed season is beatable, and no published experiment isolates overwintering skill from luck.
- **Fix:** add a `winter_survival` driver that establishes colonies, orders syrup/treatments/queens, feeds and treats before day 240, requeens, accepts a pollination contract, and harvests; publish its NAV band. Add a two-arm counterfactual on seed 1 asserting the careful arm has more survivors, higher `effectiveHives`, more fulfilled contracts, and higher terminal NAV. Then rebalance fixed costs/yields and enforce a published profitability floor. [[lat.md/runner-scripts#Lifecycle drivers]]

## F-09 — Medium — documentation/source drift and probe reproducibility

- **Evidence:** [[lat.md/livestock#Apiary]] lists the winter-loss curve and calibrated apiary economics as part of the live apiary module; [[lat.md/nutrient-herd-detail#Reserves and mortality]] describes `reserveCoverageDays` / `dailyMortality`, which are only called on the herd path (`livestock-reserves.ts:188,266,280-285`), never for colonies. [[lat.md/validity-evidence#Baselines]] still says the script is profitable on one of three seeds while the committed artifact says `profitable:false` on all three. Runtime `bun run farmbench --help`, `catalog check`, and seeded drivers all failed with injected `EIO reading "/workspace/farmer-bench/src/..."` across three bun binaries.
- **Effect:** an agent reading the docs would overestimate what is shipped; audits cannot be reproduced in this environment.
- **Fix:** update the linked lat.md sections to mark the winter curve/reserve helpers as test-only or herd-only until F-01–F-03 land, and align the baselines prose with the artifact; re-run fixed-seed probes once the filesystem is healthy and record the observed command output in this folder.

## F-10 — Info (verified working, no fix required)

- `apiary` tick system is in `CANONICAL_SYSTEM_ORDER` (`tick.ts:18-35`), assembled by `createStandardSystems` (`systems.ts:16,167-169`), passed by the facade (`facade.ts:242-256`) and dispatcher (`dispatcher.ts:393,414-415`), with standard/realism separation preserved ([[lat.md/architecture#Rulesets and comparability]]).
- `manage_bees` is registered once with phase `M/A/E` (`tools/livestock/apiary.ts:30-42`); `get_apiary_quality` is a real read (`foundation.ts:95-100,382-427,574-581`); provider schemas expose bee arguments via `COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:115-186,239-247`) and aliases are normalized at invoke (`registry-types.ts:199-233,240-281`; `dispatcher.ts:1161,1308`). [[lat.md/tool-domains#Schema fallbacks]]
- Colony establishment, syrup feeding, mite treatment (including forced condemnation), requeening, and splitting all mutate state, consume real inventory, and post balanced ledger entries (`registry-livestock-bees.ts:100-162`; `registry-livestock-bees-actions.ts:207-341,377-619,621-752`).
- Bee supplies are purchasable via `order_input` from `coop_standard` and delivered as inventory lots (`inputs.ts:30-48`; `input-market.ts:507,758-762,930`; `products/manifest.json`).
- Queen failure, queenless population loss, and requeening recovery are live from `apiary.json:24-27` (`bees.ts:654-681,682-683,808-822`; `registry-livestock-bees-actions.ts:702-723`).
- Surviving colonies drive pollination yield (`agronomy.ts:531,731-744`), contracts settle cash (`bees.ts:963-1049`), and honey harvest mints a graded saleable lot (`registry-apiary-harvest.ts:115-181,241-295`; `registry-livestock-sales.ts:113-118,176,212-224`).
- Clock is 1460 ticks/year (`clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`); scoring is dual-basis (`scoring.ts#scoreFarmRun`); apiary fields are validated each tick (`invariants-livestock.ts:279-314`). [[lat.md/invariants#Livestock and community]]

## Recommended fix order

1. **F-01, F-02** — make winter loss and both winter feed windows settle real colony outcomes; without these the lens has no mechanic.
2. **F-03, F-04** — make the feed countdown causal and mites capable of reaching damaging thresholds so management choices matter.
3. **F-07, F-06** — expose reserves, risk, split readiness, enabling arguments, and a state-aware treatment guard; close the requeening recovery gap.
4. **F-05** — promote calibrated apiary bands from metadata/tests into pricing and ration logic, with catalog checks for intentional deviations.
5. **F-08** — add the winter-survival driver and counterfactual, then rebalance economics and enforce a profitability floor.
6. **F-09** — align docs with implemented state and re-run fixed-seed probes when the environment permits; F-10 needs no work.
